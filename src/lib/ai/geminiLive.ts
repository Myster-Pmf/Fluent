import { GoogleGenAI, Modality } from '@google/genai';
import { getAIConfig, getAppMode } from '@/lib/config';
import { getAPIURL } from '@/lib/config';
import { PROMPTS } from './prompts';
import type { RoleplayScenario, RoleplayMessage } from '@/types';
import { generateId } from '@/lib/utils';

const SEND_SAMPLE_RATE = 16000;
const RECEIVE_SAMPLE_RATE = 24000;

export type GeminiLiveCallbacks = {
  onTranscript: (text: string, role: 'user' | 'ai') => void;
  onAudioData: (audioData: Float32Array) => void;
  onStatusChange: (status: 'connecting' | 'connected' | 'listening' | 'speaking' | 'error' | 'ended') => void;
  onError: (error: Error) => void;
};

export class GeminiLiveSession {
  private client: GoogleGenAI | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private session: any = null;
  private mediaStream: MediaStream | null = null;
  private inputContext: AudioContext | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private outputContext: AudioContext | null = null;
  private nextPlayTime = 0;
  private callbacks: GeminiLiveCallbacks;
  private scenario: RoleplayScenario;
  private messages: RoleplayMessage[] = [];
  private isEnded = false;
  private isSessionReady = false; // true only after onopen fires
  private aiTextBuffer = '';

  constructor(scenario: RoleplayScenario, callbacks: GeminiLiveCallbacks) {
    this.scenario = scenario;
    this.callbacks = callbacks;
  }

  // ─── Public API ────────────────────────────────────────────────────────────

  async connect(): Promise<void> {
    try {
      this.callbacks.onStatusChange('connecting');
      const mode = getAppMode();
      const config = getAIConfig();

      console.log('[GeminiLive] connect() mode=', mode, 'model=', config.geminiLiveModel, 'hasKey=', !!config.geminiApiKey);

      if (mode === 'local') {
        if (!config.geminiApiKey) {
          throw new Error('Gemini API key not configured. Go to Settings → AI Configuration.');
        }
        await this.connectDirect(config.geminiApiKey, config.geminiLiveModel);
      } else {
        await this.connectViaProxy();
      }
    } catch (error) {
      console.error('[GeminiLive] connect() failed:', error);
      this.callbacks.onStatusChange('error');
      this.callbacks.onError(error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    this.isEnded = true;
    this.isSessionReady = false;

    // 1. Null session immediately
    const sessionToClose = this.session;
    this.session = null;

    // 2. Stop worklet first — kills audio sends
    if (this.workletNode) {
      this.workletNode.port.postMessage('stop');
      this.workletNode.port.onmessage = null;
      this.workletNode.disconnect();
      this.workletNode = null;
    }

    // 3. Stop mic tracks
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }

    // 4. Close audio contexts
    if (this.inputContext) {
      try { await this.inputContext.close(); } catch { /* ignore */ }
      this.inputContext = null;
    }
    if (this.outputContext) {
      try { await this.outputContext.close(); } catch { /* ignore */ }
      this.outputContext = null;
    }

    // 5. Close Gemini session last
    if (sessionToClose) {
      try { sessionToClose.close(); } catch { /* ignore */ }
    }
  }

  getMessages(): RoleplayMessage[] {
    return [...this.messages];
  }

  // ─── Direct Connection (local mode) ────────────────────────────────────────

  private async connectDirect(apiKey: string, model: string): Promise<void> {
    this.client = new GoogleGenAI({ apiKey });

    const systemPrompt = PROMPTS.roleplaySystem(
      this.scenario.aiRole,
      this.scenario.userRole,
      this.scenario.context,
      this.scenario.difficulty
    );

    // live.connect() resolves with the Session once WS is open
    this.session = await this.client.live.connect({
      model: model || 'models/gemini-2.0-flash-live-001',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: localStorage.getItem('gemini_voice') || 'Aoede',
            },
          },
        },
        systemInstruction: {
          parts: [{ text: systemPrompt }],
          role: 'user',
        },
      },
      callbacks: {
        onopen: () => {
          console.log('[GeminiLive] WebSocket opened');
          this.isSessionReady = true;
          this.callbacks.onStatusChange('listening');
        },
        onmessage: (msg: unknown) => this.handleMessage(msg),
        onerror: (e: ErrorEvent) => {
          console.error('[GeminiLive] error:', e);
          if (!this.isEnded) {
            this.callbacks.onError(new Error(e.message || 'Gemini Live error'));
            this.callbacks.onStatusChange('error');
          }
        },
        onclose: (e: CloseEvent) => {
          console.warn('[GeminiLive] closed — code:', e.code, '| reason:', e.reason || '(no reason)');
          this.isSessionReady = false;
          if (!this.isEnded) {
            // Surface the close reason as an error so the UI can show it
            const msg = e.reason
              ? `Connection closed: ${e.reason}`
              : `Connection closed (code ${e.code}). Check your Gemini API key and model name in Settings.`;
            this.callbacks.onError(new Error(msg));
            this.callbacks.onStatusChange('error');
          }
        },
      },
    });

    console.log('[GeminiLive] Session obtained, starting mic...');
    this.isSessionReady = true;
    this.callbacks.onStatusChange('listening');

    // Start mic AFTER session is established
    await this.startMicWorklet();
  }

  // ─── Proxy Connection (cloud mode) ─────────────────────────────────────────

  private async connectViaProxy(): Promise<void> {
    const token = localStorage.getItem('fluent_auth_token');
    const wsUrl = `${getAPIURL().replace('http', 'ws')}/gemini-proxy`;
    const ws = new WebSocket(wsUrl);

    await new Promise<void>((resolve, reject) => {
      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'auth', token }));
        ws.send(JSON.stringify({ type: 'init', scenario: this.scenario }));
        this.isSessionReady = true;
        resolve();
      };
      ws.onerror = () => reject(new Error('WebSocket proxy error'));
    });

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'transcript') {
          this.callbacks.onTranscript(data.text, data.role);
        } else if (data.type === 'audio') {
          const bytes = Uint8Array.from(atob(data.audio), c => c.charCodeAt(0));
          const samples = new Float32Array(bytes.length / 2);
          const view = new DataView(bytes.buffer);
          for (let i = 0; i < samples.length; i++) {
            samples[i] = view.getInt16(i * 2, true) / 32768;
          }
          this.playAudioChunk(samples);
          this.callbacks.onAudioData(samples);
        } else if (data.type === 'status') {
          this.callbacks.onStatusChange(data.status);
        }
      } catch { /* ignore parse errors */ }
    };

    ws.onerror = () => {
      this.callbacks.onError(new Error('WebSocket proxy error'));
      this.callbacks.onStatusChange('error');
    };
    ws.onclose = () => {
      this.isSessionReady = false;
      if (!this.isEnded) this.callbacks.onStatusChange('ended');
    };

    await this.startMicWorklet((chunk) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'audio', data: this.arrayBufferToBase64(chunk) }));
      }
    });

    this.callbacks.onStatusChange('listening');
  }

  // ─── Microphone (AudioWorklet) ─────────────────────────────────────────────

  private async startMicWorklet(onChunk?: (chunk: ArrayBuffer) => void): Promise<void> {
    this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    this.inputContext = new AudioContext({ sampleRate: SEND_SAMPLE_RATE });

    await this.inputContext.audioWorklet.addModule('/audio-processor.js');

    const source = this.inputContext.createMediaStreamSource(this.mediaStream);
    this.workletNode = new AudioWorkletNode(this.inputContext, 'pcm-processor');

    this.workletNode.port.onmessage = (event) => {
      if (this.isEnded || !this.isSessionReady) return;

      const float32: Float32Array = event.data;
      const pcm16 = this.float32ToPCM16(float32);
      const buffer = pcm16.buffer as ArrayBuffer;

      if (this.session && !onChunk) {
        try {
          // Correct API: sendRealtimeInput({ audio: { data: base64, mimeType } })
          this.session.sendRealtimeInput({
            audio: {
              data: this.arrayBufferToBase64(buffer),
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } catch { /* session may be closing */ }
      } else if (onChunk) {
        onChunk(buffer);
      }
    };

    source.connect(this.workletNode);
    // Do NOT connect to destination — no mic playback
  }

  // ─── Incoming message handler ──────────────────────────────────────────────

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private handleMessage(msg: any): void {
    if (!msg || this.isEnded) return;

    console.log('[GeminiLive] msg keys:', Object.keys(msg.serverContent || {}), JSON.stringify(msg).slice(0, 200));

    if (msg.serverContent?.modelTurn?.parts) {
      const parts = msg.serverContent.modelTurn.parts;

      for (const part of parts) {
        // AI audio chunk (PCM16 @ 24kHz, base64)
        if (part.inlineData?.data) {
          const audioBytes = Uint8Array.from(atob(part.inlineData.data), c => c.charCodeAt(0));
          const samples = new Float32Array(audioBytes.length / 2);
          const view = new DataView(audioBytes.buffer);
          for (let i = 0; i < samples.length; i++) {
            samples[i] = view.getInt16(i * 2, true) / 32768;
          }
          this.callbacks.onStatusChange('speaking');
          this.playAudioChunk(samples);
          this.callbacks.onAudioData(samples);
        }

        // AI text (streaming chunks — available if TEXT modality enabled)
        if (part.text) {
          this.aiTextBuffer += part.text;
          this.callbacks.onTranscript(this.aiTextBuffer, 'ai');
        }
      }
    }

    // AI turn complete
    if (msg.serverContent?.turnComplete) {
      if (this.aiTextBuffer.trim()) {
        this.messages.push({
          id: generateId(),
          role: 'ai',
          text: this.aiTextBuffer.trim(),
          timestamp: new Date(),
        });
        this.aiTextBuffer = '';
      } else {
        this.aiTextBuffer = '';
      }
      if (!this.isEnded) this.callbacks.onStatusChange('listening');
    }

    // User speech transcription (available if inputAudioTranscription enabled)
    if (msg.serverContent?.inputTranscription?.text) {
      const userText = msg.serverContent.inputTranscription.text.trim();
      if (userText) {
        this.messages.push({
          id: generateId(),
          role: 'user',
          text: userText,
          timestamp: new Date(),
        });
        this.callbacks.onTranscript(userText, 'user');
      }
    }

    // Output transcription (some models return this instead of part.text)
    if (msg.serverContent?.outputTranscription?.text) {
      const aiText = msg.serverContent.outputTranscription.text.trim();
      if (aiText) {
        this.aiTextBuffer = aiText;
        this.callbacks.onTranscript(aiText, 'ai');
      }
    }
  }

  // ─── Sequenced Audio Playback ──────────────────────────────────────────────

  private playAudioChunk(samples: Float32Array): void {
    if (!this.outputContext) {
      this.outputContext = new AudioContext({ sampleRate: RECEIVE_SAMPLE_RATE });
      this.nextPlayTime = this.outputContext.currentTime + 0.1;
    }

    const now = this.outputContext.currentTime;
    if (this.nextPlayTime < now) {
      this.nextPlayTime = now + 0.05;
    }

    const buffer = this.outputContext.createBuffer(1, samples.length, RECEIVE_SAMPLE_RATE);
    buffer.copyToChannel(samples, 0);

    const source = this.outputContext.createBufferSource();
    source.buffer = buffer;
    source.connect(this.outputContext.destination);
    source.start(this.nextPlayTime);

    this.nextPlayTime += buffer.duration;
  }

  // ─── Utilities ─────────────────────────────────────────────────────────────

  private float32ToPCM16(float32Array: Float32Array): Int16Array {
    const pcm = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      const s = Math.max(-1, Math.min(1, float32Array[i]));
      pcm[i] = s < 0 ? s * 32768 : s * 32767;
    }
    return pcm;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 8192;
    for (let i = 0; i < bytes.byteLength; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }
}
