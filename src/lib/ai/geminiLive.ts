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
  private audioContext: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private outputAudioContext: AudioContext | null = null;
  private callbacks: GeminiLiveCallbacks;
  private scenario: RoleplayScenario;
  private messages: RoleplayMessage[] = [];
  private isEnded = false;

  constructor(scenario: RoleplayScenario, callbacks: GeminiLiveCallbacks) {
    this.scenario = scenario;
    this.callbacks = callbacks;
  }

  async connect(): Promise<void> {
    try {
      this.callbacks.onStatusChange('connecting');
      const mode = getAppMode();
      const config = getAIConfig();

      if (mode === 'local') {
        if (!config.geminiApiKey) {
          throw new Error('Gemini API key not configured. Please add it in Settings → AI Configuration.');
        }
        await this.connectDirect(config.geminiApiKey, config.geminiLiveModel);
      } else {
        await this.connectViaProxy();
      }
    } catch (error) {
      this.callbacks.onStatusChange('error');
      this.callbacks.onError(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private async connectDirect(apiKey: string, model: string): Promise<void> {
    this.client = new GoogleGenAI({ apiKey });

    const systemPrompt = PROMPTS.roleplaySystem(
      this.scenario.aiRole,
      this.scenario.userRole,
      this.scenario.context,
      this.scenario.difficulty
    );

    this.session = await this.client.live.connect({
      model: model || 'models/gemini-2.0-flash-live-001',
      config: {
        responseModalities: [Modality.AUDIO, Modality.TEXT],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: localStorage.getItem('gemini_voice') || 'Aoede',
            },
          },
        },
        // Enable input (user speech) transcription so we get user text back
        inputAudioTranscription: {},
        systemInstruction: {
          parts: [{ text: systemPrompt }],
          role: 'user',
        },
      },
      callbacks: {
        onmessage: (msg: unknown) => this.handleMessage(msg),
        onerror: (e: { message?: string }) => {
          if (!this.isEnded) {
            this.callbacks.onError(new Error(e.message || 'Gemini Live error'));
            this.callbacks.onStatusChange('error');
          }
        },
        onclose: () => {
          if (!this.isEnded) {
            this.callbacks.onStatusChange('ended');
          }
        },
      },
    });

    await this.startMicrophone();
    this.callbacks.onStatusChange('connected');
  }

  // In production, connect via WebSocket proxy on the Cloudflare Worker
  private async connectViaProxy(): Promise<void> {
    const token = localStorage.getItem('fluent_auth_token');
    const wsUrl = `${getAPIURL().replace('http', 'ws')}/gemini-proxy`;

    const ws = new WebSocket(wsUrl);

    // Send auth token as first message
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'auth', token }));
      ws.send(JSON.stringify({
        type: 'init',
        scenario: this.scenario,
      }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'transcript') {
          this.addMessage(data.text, data.role);
          this.callbacks.onTranscript(data.text, data.role);
        } else if (data.type === 'audio') {
          // data.audio is base64
          const bytes = Uint8Array.from(atob(data.audio), c => c.charCodeAt(0));
          const float32 = new Float32Array(bytes.buffer);
          this.callbacks.onAudioData(float32);
        } else if (data.type === 'status') {
          this.callbacks.onStatusChange(data.status);
        }
      } catch {
        // ignore parse errors
      }
    };

    ws.onerror = () => {
      this.callbacks.onError(new Error('WebSocket error'));
      this.callbacks.onStatusChange('error');
    };

    ws.onclose = () => {
      if (!this.isEnded) this.callbacks.onStatusChange('ended');
    };

    await this.startMicrophone((chunk) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'audio', data: btoa(String.fromCharCode(...new Uint8Array(chunk))) }));
      }
    });

    this.callbacks.onStatusChange('connected');
  }

  private async startMicrophone(onChunk?: (chunk: ArrayBuffer) => void): Promise<void> {
    this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    this.audioContext = new AudioContext({ sampleRate: SEND_SAMPLE_RATE });

    const source = this.audioContext.createMediaStreamSource(this.mediaStream);
    this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);

    source.connect(this.processor);
    this.processor.connect(this.audioContext.destination);

    this.processor.onaudioprocess = (event) => {
      if (this.isEnded) return;

      const inputData = event.inputBuffer.getChannelData(0);
      const pcm16 = this.float32ToPCM16(inputData);
      const pcm16Buffer = pcm16.buffer as ArrayBuffer;

      if (this.session && !onChunk) {
        // Direct Gemini session
        this.session.sendRealtimeInput([{ mimeType: 'audio/pcm;rate=16000', data: this.arrayBufferToBase64(pcm16Buffer) }]);
      } else if (onChunk) {
        onChunk(pcm16Buffer);
      }
    };
  }

  // Accumulate streamed text from model turn
  private aiTextBuffer = '';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private handleMessage(msg: any): void {
    if (!msg) return;

    // Model is actively speaking/generating
    if (msg.serverContent?.modelTurn?.parts) {
      const parts = msg.serverContent.modelTurn.parts;

      for (const part of parts) {
        // Handle audio response (PCM16 @ 24kHz, base64 encoded)
        if (part.inlineData && part.inlineData.data) {
          const audioBytes = Uint8Array.from(atob(part.inlineData.data), c => c.charCodeAt(0));
          const samples = new Float32Array(audioBytes.length / 2);
          const view = new DataView(audioBytes.buffer);
          for (let i = 0; i < samples.length; i++) {
            samples[i] = view.getInt16(i * 2, true) / 32768;
          }
          this.playAudio(samples);
          this.callbacks.onAudioData(samples);
          this.callbacks.onStatusChange('speaking');
        }

        // Accumulate streamed text chunks
        if (part.text) {
          this.aiTextBuffer += part.text;
          // Fire live transcript update with accumulated text
          this.callbacks.onTranscript(this.aiTextBuffer, 'ai');
        }
      }
    }

    // Turn is complete — commit the accumulated AI text as a message
    if (msg.serverContent?.turnComplete) {
      if (this.aiTextBuffer.trim()) {
        const finalText = this.aiTextBuffer.trim();
        this.aiTextBuffer = '';
        // Store the completed message
        const message = {
          id: generateId(),
          role: 'ai' as const,
          text: finalText,
          timestamp: new Date(),
        };
        this.messages.push(message);
      } else {
        this.aiTextBuffer = '';
      }
      this.callbacks.onStatusChange('listening');
    }

    // Input transcription (user's speech recognized by Gemini)
    if (msg.serverContent?.inputTranscription?.text) {
      const userText = msg.serverContent.inputTranscription.text;
      if (userText.trim()) {
        const message = {
          id: generateId(),
          role: 'user' as const,
          text: userText.trim(),
          timestamp: new Date(),
        };
        this.messages.push(message);
        this.callbacks.onTranscript(userText.trim(), 'user');
      }
    }
  }

  private playAudio(samples: Float32Array): void {
    if (!this.outputAudioContext) {
      this.outputAudioContext = new AudioContext({ sampleRate: RECEIVE_SAMPLE_RATE });
    }

    const buffer = this.outputAudioContext.createBuffer(1, samples.length, RECEIVE_SAMPLE_RATE);
    const samplesFixed = new Float32Array(samples.buffer as ArrayBuffer);
    buffer.copyToChannel(samplesFixed, 0);

    const source = this.outputAudioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(this.outputAudioContext.destination);
    source.start();
  }

  private addMessage(text: string, role: 'user' | 'ai'): void {
    const message: RoleplayMessage = {
      id: generateId(),
      role,
      text,
      timestamp: new Date(),
    };
    this.messages.push(message);
    // Note: caller is responsible for firing onTranscript to avoid duplication
  }

  private float32ToPCM16(float32Array: Float32Array): Int16Array {
    const pcm = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      const sample = Math.max(-1, Math.min(1, float32Array[i]));
      pcm[i] = sample < 0 ? sample * 32768 : sample * 32767;
    }
    return pcm;
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  getMessages(): RoleplayMessage[] {
    return [...this.messages];
  }

  async disconnect(): Promise<void> {
    this.isEnded = true;

    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }

    if (this.audioContext) {
      await this.audioContext.close();
      this.audioContext = null;
    }

    if (this.outputAudioContext) {
      await this.outputAudioContext.close();
      this.outputAudioContext = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }

    if (this.session) {
      try { this.session.close?.(); } catch { /* ignore */ }
      this.session = null;
    }
  }
}
