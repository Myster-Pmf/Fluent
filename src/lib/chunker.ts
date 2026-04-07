/**
 * Podcast audio chunking — decodes audio, slices it into 3-minute segments,
 * and groups two segments into a single podcast lesson (~6 minutes).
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

export interface ChunkResult {
  podcastMetas: PodcastMeta[];
  chunks: Array<{ chunk: PodcastChunk; blob: Blob }>;
}

export async function chunkAudioFile(
  file: File,
  podcastName: string,
  segmentDurationMinutes: number,
  onProgress?: ChunkingProgressCallback
): Promise<ChunkResult> {
  const uploadGroupId = generateId();
  const segmentDurationSec = segmentDurationMinutes * 60;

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
  const totalSegments = Math.ceil(totalDuration / segmentDurationSec);
  const totalLessons = Math.ceil(totalSegments / 2);

  onProgress?.({ stage: 'chunking', current: 0, total: totalSegments, percent: 10 });

  const podcastMetas: PodcastMeta[] = [];
  const chunks: Array<{ chunk: PodcastChunk; blob: Blob }> = [];

  for (let lessonIndex = 0; lessonIndex < totalLessons; lessonIndex++) {
    const lessonId = generateId();
    const lessonNumber = lessonIndex + 1;
    const lessonStartSegment = lessonIndex * 2;
    const lessonEndSegmentExclusive = Math.min(lessonStartSegment + 2, totalSegments);
    const lessonSegmentCount = lessonEndSegmentExclusive - lessonStartSegment;
    let lessonDurationSeconds = 0;

    for (let segmentOffset = 0; segmentOffset < lessonSegmentCount; segmentOffset++) {
      const globalSegmentIndex = lessonStartSegment + segmentOffset;
      const startSec = globalSegmentIndex * segmentDurationSec;
      const endSec = Math.min((globalSegmentIndex + 1) * segmentDurationSec, totalDuration);
      const durationSec = endSec - startSec;

      const slicedBuffer = sliceAudioBuffer(audioBuffer, startSec, endSec);
      const wavBuffer = audioBufferToWav(slicedBuffer);
      const blob = new Blob([wavBuffer], { type: 'audio/wav' });

      lessonDurationSeconds += Math.round(durationSec);

      const chunk: PodcastChunk = {
        id: generateId(),
        podcastId: lessonId,
        podcastName: `${podcastName} · Part ${lessonNumber}`,
        sourcePodcastId: uploadGroupId,
        sourcePodcastName: podcastName,
        lessonIndex,
        totalLessons,
        lessonTitle: `${podcastName} · Part ${lessonNumber}`,
        segmentInLesson: segmentOffset + 1,
        chunkIndex: segmentOffset,
        totalChunks: lessonSegmentCount,
        durationSeconds: Math.round(durationSec),
        blob,
        isCompleted: false,
      };

      chunks.push({ chunk, blob });

      const percent = 10 + Math.round(((globalSegmentIndex + 1) / totalSegments) * 80);
      onProgress?.({ stage: 'chunking', current: globalSegmentIndex + 1, total: totalSegments, percent });
    }

    podcastMetas.push({
      id: lessonId,
      name: `${podcastName} · Part ${lessonNumber}`,
      sourcePodcastId: uploadGroupId,
      sourcePodcastName: podcastName,
      lessonIndex,
      totalLessons,
      totalChunks: lessonSegmentCount,
      chunkDurationMinutes: segmentDurationMinutes,
      totalDurationSeconds: lessonDurationSeconds,
      isAdminContent: false,
      createdAt: new Date(),
    });
  }

  onProgress?.({ stage: 'saving', current: 0, total: chunks.length, percent: 90 });
  onProgress?.({ stage: 'done', current: chunks.length, total: chunks.length, percent: 100 });

  return { podcastMetas, chunks };
}
