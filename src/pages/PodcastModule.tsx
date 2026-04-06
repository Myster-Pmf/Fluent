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

  useEffect(() => { loadPodcasts(); }, []);

  const loadPodcasts = async () => {
    const list = await dataService.getPodcastList();
    setPodcasts(list);
  };

  useEffect(() => {
    const chunk = chunks[currentChunkIndex];
    if (!chunk?.blob) { setAudioUrl(null); return; }
    const typed = new Blob([chunk.blob], { type: 'audio/wav' });
    const url = URL.createObjectURL(typed);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [chunks, currentChunkIndex]);

  useEffect(() => {
    if (!recordingBlob) { setRecordingUrl(null); return; }
    const url = URL.createObjectURL(recordingBlob);
    setRecordingUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [recordingBlob]);

  const handleSelectPodcast = async (podcast: PodcastMeta) => {
    setSelectedPodcast(podcast);
    const chunkList = await dataService.getPodcastChunks(podcast.id);
    setChunks(chunkList);
    setCurrentChunkIndex(0);
    resetRec();
  };

  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'audio/*': ['.mp3', '.m4a', '.wav'] },
    onDrop: async (acceptedFiles) => {
      const file = acceptedFiles[0];
      if (!file) return;
      try {
        const meta = await processPodcast(file, file.name.replace(/\.[^/.]+$/, ''), 2);
        await loadPodcasts();
        toast.success('Podcast processed successfully!');
        handleSelectPodcast(meta);
      } catch {
        toast.error('Failed to process podcast');
      }
    }
  });

  const handleChunkComplete = async () => {
    if (!selectedPodcast || !chunks[currentChunkIndex]) return;
    const chunk = chunks[currentChunkIndex];
    chunk.isCompleted = true;
    await dataService.savePodcastChunk(chunk);

    if (currentChunkIndex < chunks.length - 1) {
      setCurrentChunkIndex(prev => prev + 1);
      resetRec();
    } else {
      toast.success('Podcast completed! Earned 50 XP');
      await handleModuleComplete('podcast', 50, selectedPodcast.totalChunks * selectedPodcast.chunkDurationMinutes * 60);
      navigate('/session');
    }
  };

  // ── Active Podcast Player ──────────────────────────────────────────────────
  if (selectedPodcast && chunks.length > 0) {
    const isLast = currentChunkIndex === chunks.length - 1;
    const completedCount = chunks.filter(c => c.isCompleted).length;

    return (
      <div className="mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="mb-5">
          <div className="flex items-center gap-3 mb-4">
            <button
              onClick={() => { setSelectedPodcast(null); resetRec(); setChunks([]); }}
              className="flex items-center gap-1 text-sm text-text-muted hover:text-text-primary transition-colors shrink-0"
            >
              <ChevronLeft size={16} /> Library
            </button>
            <h1 className="font-display text-sm font-bold truncate flex-1 text-center">{selectedPodcast.name}</h1>
            <Badge variant="accent" className="shrink-0">{currentChunkIndex + 1} / {chunks.length}</Badge>
          </div>
          <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-500 rounded-full"
              style={{ width: `${(completedCount / chunks.length) * 100}%` }}
            />
          </div>
          <p className="text-xs text-text-muted mt-1.5">{completedCount} of {chunks.length} segments completed</p>
        </header>

        {/* Loading state */}
        {!audioUrl ? (
          <Card className="flex flex-col items-center justify-center p-12 gap-4">
            <div className="w-12 h-12 rounded-full border-4 border-accent/20 border-t-accent animate-spin" />
            <p className="text-sm text-text-muted">Loading segment...</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Step 1 */}
            <Card className="p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
                  <span className="text-sm font-semibold text-text-primary">Listen</span>
                </div>
                <span className="text-xs text-text-muted">Segment {currentChunkIndex + 1}</span>
              </div>
              <AudioPlayer url={audioUrl} format="wav" title={`Segment ${currentChunkIndex + 1}`} />
            </Card>

            {/* Step 2 */}
            <Card className="p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
                <span className="text-sm font-semibold text-text-primary">Shadow it</span>
              </div>
              <div className="flex flex-col items-center">
                {!recordingUrl ? (
                  <>
                    <RecordButton isRecording={isRecording} onClick={isRecording ? stopRec : startRec} />
                    <p className="mt-3 text-sm text-text-muted text-center max-w-xs">
                      {isRecording ? 'Recording... tap to stop' : 'Tap to record yourself repeating the segment'}
                    </p>
                  </>
                ) : (
                  <div className="w-full space-y-4">
                    <PlaybackBar url={recordingUrl} onRerecord={resetRec} />
                    <Button onClick={handleChunkComplete} className="w-full">
                      {isLast
                        ? <><Check size={16} className="mr-2" /> Finish Podcast</>
                        : <>Next Segment <ChevronRight size={16} className="ml-2" /></>
                      }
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

  // ── Library View ──────────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
      <header className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500">
          <Headphones size={28} />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
          Podcast Shadowing
        </h1>
        <p className="mt-1 text-text-muted text-sm">Upload audio and practice shadowing chunk by chunk.</p>
      </header>

      {/* Upload Area */}
      <div {...getRootProps()} className="mb-6 cursor-pointer">
        <input {...getInputProps()} />
        <Card className="flex flex-col items-center justify-center border-2 border-dashed border-bg-tertiary bg-bg-secondary/30 py-8 sm:py-12 text-center hover:border-accent hover:bg-accent/5 transition-colors rounded-2xl">
          {isProcessing ? (
            <>
              <Headphones size={36} className="text-accent mb-3 animate-pulse" />
              <h3 className="font-semibold">Processing...</h3>
              <p className="text-sm text-text-muted mt-1">{progress?.stage} - {progress?.percent}%</p>
              <div className="w-48 sm:w-64 h-2 bg-bg-tertiary rounded-full mt-3 overflow-hidden">
                <div className="h-full bg-accent transition-all rounded-full" style={{ width: `${progress?.percent ?? 0}%` }} />
              </div>
            </>
          ) : (
            <>
              <div className="mb-3 rounded-full bg-bg-tertiary p-3">
                <Upload size={22} className="text-text-secondary" />
              </div>
              <h3 className="font-semibold text-base text-text-primary">Upload an Audio File</h3>
              <p className="text-sm text-text-muted mt-1 max-w-xs">Drag and drop an MP3 or WAV, or tap to browse</p>
            </>
          )}
        </Card>
      </div>

      {/* Library */}
      {podcasts.length > 0 && (
        <div>
          <h2 className="font-display text-base font-bold mb-3 text-text-primary">Your Library</h2>
          <div className="space-y-2 sm:grid sm:grid-cols-2 sm:gap-3 sm:space-y-0">
            {podcasts.map((podcast) => (
              <Card
                key={podcast.id}
                className="flex items-center p-3 sm:p-4 hover:border-accent cursor-pointer group transition-all"
                onClick={() => handleSelectPodcast(podcast)}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent mr-3 shrink-0">
                  <Play size={16} className="ml-0.5" />
                </div>
                <div className="flex-1 overflow-hidden">
                  <h3 className="font-semibold text-sm truncate group-hover:text-accent transition-colors">{podcast.name}</h3>
                  <p className="text-xs text-text-muted">{podcast.totalChunks} segments - ~{podcast.chunkDurationMinutes} min each</p>
                </div>
                <ChevronRight size={15} className="text-text-muted group-hover:text-accent transition-colors shrink-0 ml-2" />
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
