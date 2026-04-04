import { getAIConfig } from '../config';

export async function generateTTS(text: string, voiceName: string = 'Puck'): Promise<Blob> {
  const config = getAIConfig();
  if (!config.geminiApiKey) {
    throw new Error('Gemini API key is required for TTS.');
  }

  // Use Gemini 2.5 Pro Preview TTS model
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro-preview-tts:generateContent?key=${config.geminiApiKey}`;

  const payload = {
    contents: [
      {
        role: "user",
        parts: [{ text }]
      }
    ],
    generationConfig: {
      temperature: 1,
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName
          }
        }
      }
    }
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`TTS generation failed: ${err}`);
  }

  const data = await response.json();
  
  try {
    const candidates = data.candidates || [];
    const parts = candidates[0]?.content?.parts || [];
    const inlineData = parts.find((p: any) => p.inlineData)?.inlineData;
    
    if (!inlineData || !inlineData.data) {
      throw new Error('No audio data returned from Gemini API');
    }
    
    // Convert base64 to Blob
    const binary = atob(inlineData.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    
    // Gemini returns raw PCM audio/L16;rate=24000. We need to wrap it into a WAV file to play in browsers
    // The exact param parsing could be robust, but we know Gemini TTS preview uses 24000Hz 16-bit PCM by default.
    let sampleRate = 24000;
    const mimeType = inlineData.mimeType || 'audio/L16;rate=24000';
    
    if (mimeType.includes('rate=')) {
      const match = mimeType.match(/rate=(\d+)/);
      if (match && match[1]) {
        sampleRate = parseInt(match[1], 10);
      }
    }

    if (mimeType.includes('audio/L16') || mimeType.includes('audio/pcm')) {
      const wavBytes = wrapPCMToWav(bytes, sampleRate, 16, 1);
      return new Blob([wavBytes.buffer as ArrayBuffer], { type: 'audio/wav' });
    }
    
    return new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
  } catch(e: any) {
      throw new Error(`Failed to parse TTS response: ${e.message}`);
  }
}

function wrapPCMToWav(audioData: Uint8Array, sampleRate: number, bitsPerSample: number, numChannels: number): Uint8Array {
  const dataSize = audioData.length;
  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const chunkSize = 36 + dataSize;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, chunkSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  // Copy PCM data
  new Uint8Array(buffer, 44).set(audioData);

  return new Uint8Array(buffer);
}
