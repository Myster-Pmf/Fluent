/**
 * Audio recording and waveform utilities.
 */

// ─── Recording ────────────────────────────────────────────────────────────────

export type RecordingMimeType = 'audio/webm;codecs=opus' | 'audio/ogg;codecs=opus' | 'audio/webm';

export function getSupportedMimeType(): RecordingMimeType {
  const types: RecordingMimeType[] = [
    'audio/webm;codecs=opus',
    'audio/ogg;codecs=opus',
    'audio/webm',
  ];
  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return 'audio/webm';
}

export interface RecordingResult {
  blob: Blob;
  durationSeconds: number;
  mimeType: string;
}

export async function startRecording(): Promise<{ recorder: MediaRecorder; stream: MediaStream }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  const mimeType = getSupportedMimeType();
  const recorder = new MediaRecorder(stream, { mimeType });
  return { recorder, stream };
}

export function assembleRecording(chunks: Blob[], mimeType: string): Blob {
  return new Blob(chunks, { type: mimeType });
}

// ─── Waveform / AnalyserNode ──────────────────────────────────────────────────

export interface WaveformAnalyser {
  analyser: AnalyserNode;
  dataArray: Uint8Array<ArrayBuffer>;
  audioContext: AudioContext;
}

export function createWaveformAnalyser(stream: MediaStream): WaveformAnalyser {
  const audioContext = new AudioContext();
  const analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.8;

  const source = audioContext.createMediaStreamSource(stream);
  source.connect(analyser);

  const dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
  return { analyser, dataArray, audioContext };
}

export function getWaveformData(analyser: AnalyserNode, dataArray: Uint8Array<ArrayBuffer>): number[] {
  analyser.getByteTimeDomainData(dataArray);
  const bars: number[] = [];
  const step = Math.floor(dataArray.length / 60);

  for (let i = 0; i < 60; i++) {
    const value = (dataArray[i * step] - 128) / 128; // -1 to 1
    bars.push(Math.abs(value));
  }
  return bars;
}

export function getFrequencyData(analyser: AnalyserNode): Uint8Array {
  const dataArray = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(dataArray);
  return dataArray;
}

// ─── Audio Blob → Data URL ────────────────────────────────────────────────────

export function createBlobUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}

export function revokeBlobUrl(url: string): void {
  URL.revokeObjectURL(url);
}

// ─── Audio Duration ───────────────────────────────────────────────────────────

export async function getAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.addEventListener('loadedmetadata', () => {
      URL.revokeObjectURL(url);
      resolve(audio.duration);
    });
    audio.addEventListener('error', () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to get audio duration'));
    });
  });
}

// ─── PCM Conversion ───────────────────────────────────────────────────────────

export function float32ToPCM16(float32Array: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32Array.length; i++) {
    const sample = Math.max(-1, Math.min(1, float32Array[i]));
    view.setInt16(i * 2, sample < 0 ? sample * 32768 : sample * 32767, true);
  }
  return buffer;
}
