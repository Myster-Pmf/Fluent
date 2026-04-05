import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, RefreshCw, Check, Star } from 'lucide-react';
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
        topic: 'A random interesting topic about culture or science', // In a real app, let user type this
        difficulty: 'intermediate',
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
      <div className="mx-auto max-w-3xl p-6 lg:p-10">
        <header className="mb-8 flex items-center justify-between">
          <Button variant="ghost" onClick={() => setActivePassage(null)} className="-ml-4">
            ← Back to Library
          </Button>
          <div className="flex gap-2">
            <Badge variant={activePassage.difficulty as any}>{activePassage.difficulty}</Badge>
            <button onClick={(e) => toggleStar(activePassage, e as any)} className="p-1 rounded hover:bg-bg-tertiary">
              <Star size={20} className={activePassage.isStarred ? "fill-warning text-warning" : "text-text-muted"} />
            </button>
          </div>
        </header>

        <div className="grid lg:grid-cols-2 gap-8">
          <div className="flex flex-col gap-6">
            <Card className="p-8 text-center leading-relaxed text-lg font-medium">
              <h2 className="font-display font-bold text-2xl mb-6">{activePassage.title}</h2>
              <p className="text-text-primary text-justify">{activePassage.content}</p>
              
              <div className="mt-8 pt-6 border-t border-bg-tertiary flex flex-col items-center">
                {!ttsAudioUrl ? (
                  <Button variant="secondary" onClick={handleSpeak} isLoading={isSynthesizing} className="w-full">
                    Read Aloud with AI 🎙️
                  </Button>
                ) : (
                  <div className="w-full">
                    <p className="text-sm text-text-muted mb-2 font-semibold">Native Speaker Pronunciation</p>
                    <AudioPlayer url={ttsAudioUrl} format="wav" title="AI Voice (Puck)" />
                  </div>
                )}
              </div>
            </Card>
          </div>

          <div className="flex flex-col h-full">
            <Card className="flex flex-col items-center justify-center p-8 bg-bg-secondary flex-1 min-h-[300px]">
              {!recordingUrl ? (
                <>
                  <RecordButton 
                    isRecording={isRecording} 
                    onClick={isRecording ? stopRec : startRec} 
                  />
                  <p className="mt-4 text-sm text-text-muted">
                    {isRecording ? "Recording... read the passage aloud" : "Tap to record your recitation"}
                  </p>
                </>
              ) : (
                <div className="w-full space-y-6">
                  <PlaybackBar url={recordingUrl} onRerecord={resetRec} />
                  <div className="flex justify-end mt-auto pt-6">
                    <Button onClick={handleComplete}>
                      Complete Practice <Check size={16} className="ml-2" />
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500 shadow-sm">
          <BookOpen size={32} />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
          Passage Recitation
        </h1>
        <p className="mt-2 text-text-muted flex justify-center items-center gap-2">
          Read aloud to improve pronunciation and flow.
          <Button variant="outline" size="sm" onClick={handleGenerate} isLoading={isGenerating}>
            <RefreshCw size={14} className={`mr-2 ${isGenerating ? 'animate-spin' : ''}`} />
            Generate New
          </Button>
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {passages.map(passage => (
          <Card 
            key={passage.id} 
            className="flex flex-col p-5 hover:border-accent cursor-pointer group h-56"
            onClick={() => setActivePassage(passage)}
          >
            <div className="flex justify-between items-start mb-3">
              <Badge variant={passage.difficulty as any}>{passage.difficulty}</Badge>
              <button onClick={(e) => toggleStar(passage, e)} className="z-10">
                <Star size={18} className={passage.isStarred ? "fill-warning text-warning" : "text-text-muted hover:text-warning transition-colors"} />
              </button>
            </div>
            <h3 className="font-display font-semibold text-lg line-clamp-2 mb-2">{passage.title}</h3>
            <p className="text-sm text-text-muted line-clamp-3 mb-auto">{passage.content}</p>
            
            <div className="mt-4 pt-3 border-t border-bg-tertiary flex justify-between text-xs font-semibold text-text-secondary">
              <span>{passage.wordCount} words</span>
              <span>Practiced {passage.doneCount}x</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
