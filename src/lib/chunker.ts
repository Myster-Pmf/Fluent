/**
 * Podcast audio chunking — decodes audio, slices it into time segments,
 * re-encodes each chunk as WAV.
 */
import audioBufferToWav from 'audiobuffer-to-wav';
import type { PodcastChunk, PodcastMeta } from '@/types';
import { generateId } from '@/lib/utils';

export interface ChunkingProgress {
  stage: 'decoding' | 'chunking' | 'saving' | 'done';
  current: number;
  total: number;
  percent: number;
}

export type ChunkingProgressCallback = (progress: ChunkingProgress) => void;

// ─── Slice AudioBuffer ────────────────────────────────────────────────────────

function sliceAudioBuffer(
  buffer: AudioBuffer,
  startSec: number,
  endSec: number
): AudioBuffer {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.floor(startSec * sampleRate);
  const endSample = Math.min(Math.floor(endSec * sampleRate), buffer.length);
  const frameCount = endSample - startSample;

  const offlineCtx = new OfflineAudioContext(
    buffer.numberOfChannels,
    frameCount,
    sampleRate
  );

  const newBuffer = offlineCtx.createBuffer(
    buffer.numberOfChannels,
    frameCount,
    sampleRate
  );

  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const channelData = buffer.getChannelData(ch).slice(startSample, endSample);
    newBuffer.copyToChannel(channelData, ch);
  }

  return newBuffer;
}

// ─── Main Chunking Function ───────────────────────────────────────────────────

export interface ChunkResult {
  podcastMeta: PodcastMeta;
  chunks: Array<{ chunk: PodcastChunk; blob: Blob }>;
}

export async function chunkAudioFile(
  file: File,
  podcastName: string,
  chunkDurationMinutes: number,
  onProgress?: ChunkingProgressCallback
): Promise<ChunkResult> {
  const podcastId = generateId();
  const chunkDurationSec = chunkDurationMinutes * 60;

  // 1. Decode
  onProgress?.({ stage: 'decoding', current: 0, total: 1, percent: 0 });
  const arrayBuffer = await file.arrayBuffer();
  const audioContext = new AudioContext();

  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
  } catch {
    throw new Error('Failed to decode audio. Supported formats: MP3, WAV, M4A, OGG, FLAC.');
  } finally {
    await audioContext.close();
  }

  const totalDuration = audioBuffer.duration;
  const totalChunks = Math.ceil(totalDuration / chunkDurationSec);

  onProgress?.({ stage: 'chunking', current: 0, total: totalChunks, percent: 10 });

  // 2. Slice into chunks
  const chunks: Array<{ chunk: PodcastChunk; blob: Blob }> = [];

  for (let i = 0; i < totalChunks; i++) {
    const startSec = i * chunkDurationSec;
    const endSec = Math.min((i + 1) * chunkDurationSec, totalDuration);
    const durationSec = endSec - startSec;

    const slicedBuffer = sliceAudioBuffer(audioBuffer, startSec, endSec);
    const wavBuffer = audioBufferToWav(slicedBuffer);
    const blob = new Blob([wavBuffer], { type: 'audio/wav' });

    const chunk: PodcastChunk = {
      id: generateId(),
      podcastId,
      podcastName,
      chunkIndex: i,
      totalChunks,
      durationSeconds: Math.round(durationSec),
      blob,
      isCompleted: false,
    };

    chunks.push({ chunk, blob });

    const percent = 10 + Math.round(((i + 1) / totalChunks) * 80);
    onProgress?.({ stage: 'chunking', current: i + 1, total: totalChunks, percent });
  }

  onProgress?.({ stage: 'saving', current: 0, total: totalChunks, percent: 90 });

  const podcastMeta: PodcastMeta = {
    id: podcastId,
    name: podcastName,
    totalChunks,
    chunkDurationMinutes,
    isAdminContent: false,
    createdAt: new Date(),
  };

  onProgress?.({ stage: 'done', current: totalChunks, total: totalChunks, percent: 100 });

  return { podcastMeta, chunks };
}
