import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Headphones, Upload, Play, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useAudioChunker } from '@/hooks/useAudioChunker';
import { AudioPlayer } from '@/components/audio/AudioPlayer';
import { RecordButton } from '@/components/audio/RecordButton';
import { PlaybackBar } from '@/components/audio/PlaybackBar';
import { useRecorder } from '@/hooks/useRecorder';
import { useSessionFlow } from '@/hooks/useSession';
import { dataService } from '@/lib/dataService';
import type { PodcastMeta, PodcastChunk } from '@/types';
import { toast } from 'sonner';

export function PodcastModule() {
  const navigate = useNavigate();
  const { handleModuleComplete } = useSessionFlow();
  
  const [podcasts, setPodcasts] = useState<PodcastMeta[]>([]);
  const [selectedPodcast, setSelectedPodcast] = useState<PodcastMeta | null>(null);
  const [chunks, setChunks] = useState<PodcastChunk[]>([]);
  const [currentChunkIndex, setCurrentChunkIndex] = useState(0);

  const { processPodcast, isProcessing, progress } = useAudioChunker();
  const { isRecording, blob: recordingBlob, start: startRec, stop: stopRec, reset: resetRec } = useRecorder();

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);

  useEffect(() => {
    loadPodcasts();
  }, []);

  const loadPodcasts = async () => {
    const list = await dataService.getPodcastList();
    setPodcasts(list);
  };

  // Create stable blob URL for the current chunk â€” revoked on chunk change or unmount
  useEffect(() => {
    const chunk = chunks[currentChunkIndex];
    if (!chunk?.blob) {
      setAudioUrl(null);
      return;
    }
    // Re-wrap with explicit MIME type to guard against IDB stripping it
    const typed = new Blob([chunk.blob], { type: 'audio/wav' });
    const url = URL.createObjectURL(typed);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [chunks, currentChunkIndex]);

  // Create stable blob URL for the recording
  useEffect(() => {
    if (!recordingBlob) {
      setRecordingUrl(null);
      return;
    }
    const url = URL.createObjectURL(recordingBlob);
    setRecordingUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [recordingBlob]);

  const handleSelectPodcast = async (podcast: PodcastMeta) => {
    setSelectedPodcast(podcast);
    const chunkList = await dataService.getPodcastChunks(podcast.id);
    setChunks(chunkList);
    setCurrentChunkIndex(0);
  };

  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'audio/*': ['.mp3', '.m4a', '.wav'] },
    onDrop: async (acceptedFiles) => {
      const file = acceptedFiles[0];
      if (!file) return;
      try {
        const meta = await processPodcast(file, file.name.replace(/\.[^/.]+$/, ''), 2); // 2 minute chunks
        await loadPodcasts();
        toast.success('Podcast processed successfully!');
        handleSelectPodcast(meta);
      } catch (e) {
        toast.error('Failed to process podcast');
      }
    }
  });

  const handleChunkComplete = async () => {
    if (!selectedPodcast || !chunks[currentChunkIndex]) return;

    // Mark current chunk complete
    const chunk = chunks[currentChunkIndex];
    chunk.isCompleted = true;
    await dataService.savePodcastChunk(chunk);

    if (currentChunkIndex < chunks.length - 1) {
      setCurrentChunkIndex(prev => prev + 1);
      resetRec();
    } else {
      // Finished all chunks!
      toast.success('Podcast completed! Earned 50 XP');
      await handleModuleComplete('podcast', 50, selectedPodcast.totalChunks * selectedPodcast.chunkDurationMinutes * 60);
      navigate('/session');
    }
  };

  if (selectedPodcast && chunks.length > 0) {
    const isLast = currentChunkIndex === chunks.length - 1;
    const completedCount = chunks.filter(c => c.isCompleted).length;

    return (
      <div className="mx-auto max-w-3xl p-4 lg:p-8">
        {/* Header */}
        <header className="mb-5">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => { setSelectedPodcast(null); resetRec(); }}
              className="flex items-center gap-1 text-sm text-text-muted hover:text-text-primary transition-colors"
            >
              <ChevronLeft size={16} /> Library
            </button>
            <h1 className="font-display text-base font-bold truncate flex-1 text-center mx-4">{selectedPodcast.name}</h1>
            <Badge variant="accent">
              {currentChunkIndex + 1} / {chunks.length}
            </Badge>
          </div>
          {/* Progress bar */}
          <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-500 rounded-full"
              style={{ width: `${((completedCount) / chunks.length) * 100}%` }}
            />
          </div>
          <p className="text-xs text-text-muted mt-1">{completedCount} of {chunks.length} segments completed</p>
        </header>

        {/* Loading state */}
        {!audioUrl ? (
          <Card className="flex flex-col items-center justify-center p-12 gap-4">
            <div className="w-12 h-12 rounded-full border-4 border-accent/20 border-t-accent animate-spin" />
            <p className="text-sm text-text-muted">Loading segmentâ€¦</p>
          </Card>
        ) : (
          <div className="space-y-5">
            {/* Listen section */}
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs uppercase tracking-widest font-bold text-text-muted">Step 1 â€” Listen</h2>
                <span className="text-xs text-text-muted">Segment {currentChunkIndex + 1}</span>
              </div>
              <AudioPlayer url={audioUrl} format="wav" title={`Segment ${currentChunkIndex + 1}`} />
            </Card>

            {/* Shadow section */}
            <Card className="p-5">
              <h2 className="text-xs uppercase tracking-widest font-bold text-text-muted mb-4">Step 2 â€” Shadow</h2>
              <div className="flex flex-col items-center">
                {!recordingUrl ? (
                  <>
                    <RecordButton isRecording={isRecording} onClick={isRecording ? stopRec : startRec} />
                    <p className="mt-3 text-sm text-text-muted text-center">
                      {isRecording ? 'Recordingâ€¦ tap to stop' : 'Tap to record yourself repeating the segment'}
                    </p>
                  </>
                ) : (
                  <div className="w-full space-y-4">
                    <PlaybackBar url={recordingUrl} onRerecord={resetRec} />
                    <Button onClick={handleChunkComplete} className="w-full">
                      {isLast ? <>Finish <Check size={16} className="ml-2" /></> : <>Next Segment <ChevronRight size={16} className="ml-2" /></>}
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl p-6 lg:p-10">
      <header className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500 shadow-sm">
          <Headphones size={32} />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
          Podcast Shadowing
        </h1>
        <p className="mt-2 text-text-muted">Upload a podcast segment and practice shadowing chunk by chunk.</p>
      </header>

      {/* Upload Area */}
      <div {...getRootProps()} className="mb-12 cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.99]">
        <input {...getInputProps()} />
        <Card className="flex flex-col items-center justify-center border-2 border-dashed border-bg-tertiary bg-bg-secondary/50 py-12 text-center hover:border-accent hover:bg-accent/5">
          {isProcessing ? (
            <>
              <div className="mb-4 text-accent animate-pulse"><Headphones size={48} /></div>
              <h3 className="font-semibold text-lg">Processing Podcast...</h3>
              <p className="text-sm text-text-muted mt-2">{progress?.stage} - {progress?.percent}%</p>
              <div className="w-64 h-2 bg-bg-tertiary rounded-full mt-4 overflow-hidden">
                <div className="h-full bg-accent transition-all" style={{ width: `${progress?.percent}%` }} />
              </div>
            </>
          ) : (
            <>
              <div className="mb-4 rounded-full bg-bg-tertiary p-4 text-text-secondary"><Upload size={24} /></div>
              <h3 className="font-semibold text-lg">Upload an Audio File</h3>
              <p className="text-sm text-text-muted mt-2 max-w-sm">Drag and drop an MP3 or WAV file, or click to browse. We'll automatically split it into manageable chunks.</p>
            </>
          )}
        </Card>
      </div>

      {/* Library */}
      {podcasts.length > 0 && (
        <div>
          <h2 className="font-display text-xl font-bold mb-4">Your Library</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {podcasts.map((podcast) => (
              <Card 
                key={podcast.id} 
                className="flex items-center p-4 hover:border-accent cursor-pointer group"
                onClick={() => handleSelectPodcast(podcast)}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent mr-4">
                  <Play size={20} className="ml-1" />
                </div>
                <div className="flex-1 overflow-hidden">
                  <h3 className="font-semibold truncate">{podcast.name}</h3>
                  <p className="text-xs text-text-muted">{podcast.totalChunks} chunks â€¢ ~{podcast.chunkDurationMinutes} min each</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

