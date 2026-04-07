import { useState, useCallback } from 'react';
import { chunkAudioFile, type ChunkingProgress } from '@/lib/chunker';
import { dataService } from '@/lib/dataService';
import type { PodcastMeta } from '@/types';

export function useAudioChunker() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<ChunkingProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processPodcast = useCallback(async (file: File, name: string, segmentDurationMinutes: number): Promise<PodcastMeta[]> => {
    setIsProcessing(true);
    setProgress(null);
    setError(null);

    try {
      const result = await chunkAudioFile(file, name, segmentDurationMinutes, setProgress);

      for (const meta of result.podcastMetas) {
        await dataService.savePodcastMeta(meta);
      }

      for (const { chunk } of result.chunks) {
        await dataService.savePodcastChunk(chunk);
      }

      setIsProcessing(false);
      return result.podcastMetas;
    } catch (e) {
      console.error('Chunking error:', e);
      setError(e instanceof Error ? e.message : 'Unknown error during chunking');
      setIsProcessing(false);
      throw e;
    }
  }, []);

  return {
    isProcessing,
    progress,
    error,
    processPodcast,
  };
}
