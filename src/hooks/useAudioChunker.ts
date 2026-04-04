import { useState, useCallback } from 'react';
import { chunkAudioFile, type ChunkingProgress } from '@/lib/chunker';
import { dataService } from '@/lib/dataService';

export function useAudioChunker() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<ChunkingProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processPodcast = useCallback(async (file: File, name: string, chunkDurationMinutes: number) => {
    setIsProcessing(true);
    setProgress(null);
    setError(null);

    try {
      const result = await chunkAudioFile(file, name, chunkDurationMinutes, setProgress);
      
      // Save metadata first
      await dataService.savePodcastMeta(result.podcastMeta);

      // Save chunks individually to prevent overwhelming memory/DB
      for (const { chunk } of result.chunks) {
        await dataService.savePodcastChunk(chunk);
      }

      setIsProcessing(false);
      return result.podcastMeta;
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
