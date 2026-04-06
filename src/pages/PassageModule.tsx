import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, RefreshCw, Check, Star, Mic, ChevronLeft } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { RecordButton } from '@/components/audio/RecordButton';
import { PlaybackBar } from '@/components/audio/PlaybackBar';
import { useRecorder } from '@/hooks/useRecorder';
import { useSessionFlow } from '@/hooks/useSession';
import { dataService } from '@/lib/dataService';
import { generatePassage } from '@/lib/ai/textTasks';
import { generateTTS } from '@/lib/ai/tts';
import { AudioPlayer } from '@/components/audio/AudioPlayer';
import type { Passage } from '@/types';
import { toast } from 'sonner';

export function PassageModule() {
  const navigate = useNavigate();
  const { handleModuleComplete } = useSessionFlow();
  
  const [passages, setPassages] = useState<Passage[]>([]);
  const [activePassage, setActivePassage] = useState<Passage | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const startTime = useRef(Date.now());

  const { isRecording, blob: recordingBlob, durationSeconds, start: startRec, stop: stopRec, reset: resetRec } = useRecorder();

  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!recordingBlob) {
      setRecordingUrl(null);
      return;
    }
    const url = URL.createObjectURL(recordingBlob);
    setRecordingUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [recordingBlob]);

  useEffect(() => {
    dataService.getPassages().then(setPassages);
  }, []);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const result = await generatePassage({
        topic: topic.trim() || 'An interesting topic about culture or science',
        difficulty,
        wordCount: 150,
      });

      const newPassage: Passage = {
        ...result,
        id: `msg_${Date.now()}`,
        userId: 'local',
        isFeatured: false,
        isSystemDefault: false,
        doneCount: 0,
        isStarred: false,
        createdAt: new Date(),
      };

      await dataService.savePassage(newPassage);
      setPassages(prev => [newPassage, ...prev]);
      setActivePassage(newPassage);
      setTtsAudioUrl(null);
      resetRec();
      toast.success('Generated new passage!');
    } catch (e) {
      toast.error('Failed to generate passage. Ensure AI keys are set.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSpeak = async () => {
    if (!activePassage) return;
    setIsSynthesizing(true);
    try {
      const blob = await generateTTS(activePassage.content, 'Puck');
      setTtsAudioUrl(URL.createObjectURL(blob));
    } catch (e: any) {
      toast.error(e.message || 'Failed to synthesize speech');
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleComplete = async () => {
    if (!activePassage || !recordingBlob) return;
    
    // Save recording
    await dataService.saveRecording({
      id: `rec_${Date.now()}`,
      userId: 'local',
      sessionId: undefined,
      blob: recordingBlob,
      durationSeconds,
      type: 'passage_recitation',
      metadata: { passageId: activePassage.id },
      createdAt: new Date()
    });

    // Update passage stats
    const updated = { ...activePassage, doneCount: activePassage.doneCount + 1 };
    await dataService.savePassage(updated);

    toast.success('Passage completed! Earned 40 XP');
    await handleModuleComplete('passage', 40, durationSeconds);
    navigate('/session');
  };

  const toggleStar = async (passage: Passage, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = { ...passage, isStarred: !passage.isStarred };
    await dataService.savePassage(updated);
    setPassages(prev => prev.map(p => p.id === passage.id ? updated : p));
    if (activePassage?.id === passage.id) {
      setActivePassage(updated);
    }
  };

  if (activePassage) {
    return (
      <div className="mx-auto max-w-3xl p-4 lg:p-8">
        <header className="mb-5 flex items-center justify-between gap-3">
          <button onClick={() => setActivePassage(null)} className="flex items-center gap-1 text-sm text-text-muted hover:text-text-primary transition-colors shrink-0">
            <ChevronLeft size={16} /> Library
          </button>
          <h2 className="font-display font-bold text-base truncate flex-1 text-center">{activePassage.title}</h2>
          <div className="flex items-center gap-2 shrink-0">
            <Badge variant={activePassage.difficulty as any}>{activePassage.difficulty}</Badge>
            <button onClick={(e) => toggleStar(activePassage, e as any)} className="p-1 rounded hover:bg-bg-tertiary">
              <Star size={18} className={activePassage.isStarred ? "fill-warning text-warning" : "text-text-muted"} />
            </button>
          </div>
        </header>

        <div className="flex flex-col lg:grid lg:grid-cols-2 gap-5">
          {/* Passage text */}
          <Card className="p-5 sm:p-8">
            <p className="text-text-primary leading-relaxed text-base">{activePassage.content}</p>
            <div className="mt-6 pt-5 border-t border-bg-tertiary">
              {!ttsAudioUrl ? (
                <Button variant="secondary" onClick={handleSpeak} isLoading={isSynthesizing} className="w-full">
                  🎙️ Listen to AI Pronunciation
                </Button>
              ) : (
                <div>
                  <p className="text-xs text-text-muted mb-2 font-semibold uppercase tracking-wider">Native Speaker</p>
                  <AudioPlayer url={ttsAudioUrl} format="wav" title="AI Voice" />
                </div>
              )}
            </div>
          </Card>

          {/* Recording */}
          <Card className="flex flex-col items-center justify-center p-6 bg-bg-secondary min-h-[220px]">
            {!recordingUrl ? (
              <>
                <RecordButton isRecording={isRecording} onClick={isRecording ? stopRec : startRec} />
                <p className="mt-4 text-sm text-text-muted text-center">
                  {isRecording ? 'Recording… read the passage aloud' : 'Tap to record your recitation'}
                </p>
              </>
            ) : (
              <div className="w-full space-y-5">
                <PlaybackBar url={recordingUrl} onRerecord={resetRec} />
                <Button onClick={handleComplete} className="w-full">
                  Complete Practice <Check size={16} className="ml-2" />
                </Button>
              </div>
            )}
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl p-4 lg:p-8">
      <header className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
          <BookOpen size={28} />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
          Passage Recitation
        </h1>
        <p className="mt-1 text-text-muted text-sm">Read aloud to improve pronunciation and flow.</p>

        {/* Generate controls */}
        <div className="mt-5 flex flex-col sm:flex-row gap-2 max-w-lg mx-auto">
          <input
            type="text"
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="Topic (e.g. space, cooking, travel…)"
            className="flex-1 rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent"
          />
          <select
            value={difficulty}
            onChange={e => setDifficulty(e.target.value as any)}
            className="rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <Button variant="secondary" size="sm" onClick={handleGenerate} isLoading={isGenerating}>
            <RefreshCw size={14} className="mr-1.5" /> Generate
          </Button>
        </div>
      </header>

      {passages.length === 0 ? (
        <div className="text-center py-16 text-text-muted">
          <BookOpen size={40} className="mx-auto mb-4 opacity-40" />
          <p>No passages yet. Generate one above to get started!</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {passages.map(passage => (
            <Card
              key={passage.id}
              className="flex flex-col p-4 sm:p-5 hover:border-accent cursor-pointer group"
              onClick={() => { setActivePassage(passage); setTtsAudioUrl(null); resetRec(); }}
            >
              <div className="flex justify-between items-start mb-3">
                <Badge variant={passage.difficulty as any}>{passage.difficulty}</Badge>
                <button onClick={(e) => toggleStar(passage, e)} className="z-10 p-0.5">
                  <Star size={16} className={passage.isStarred ? "fill-warning text-warning" : "text-text-muted hover:text-warning transition-colors"} />
                </button>
              </div>
              <h3 className="font-display font-semibold text-base line-clamp-2 mb-1.5 group-hover:text-accent transition-colors">{passage.title}</h3>
              <p className="text-sm text-text-muted line-clamp-3 mb-auto">{passage.content}</p>
              <div className="mt-3 pt-3 border-t border-bg-tertiary flex justify-between text-xs font-medium text-text-secondary">
                <span>{passage.wordCount} words</span>
                <span className="flex items-center gap-1"><Mic size={10} /> {passage.doneCount}x</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
