import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Check, ArrowRight, RotateCcw, Plus, RefreshCw, Volume2, Settings2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useSessionFlow } from '@/hooks/useSession';
import { dataService } from '@/lib/dataService';
import { getWordInfo, generatePhrases, toPhrasesObjects } from '@/lib/ai/textTasks';
import type { Phrase } from '@/types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const TOPICS = ['Travel & Restaurants', 'Business & Work', 'Daily Life', 'Shopping', 'Health & Fitness', 'Technology', 'Social & Culture'];
const STYLES = ['casual', 'formal', 'idiomatic'];

export function PhrasesModule() {
  const navigate = useNavigate();
  const { handleModuleComplete } = useSessionFlow();
  
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [wordInfo, setWordInfo] = useState<{ phonetic: string; example: string } | null>(null);
  const [isLoadingPhonetics, setIsLoadingPhonetics] = useState(false);
  const [topic, setTopic] = useState('Travel & Restaurants');
  const [style, setStyle] = useState<'casual' | 'formal' | 'idiomatic'>('casual');
  const [showGenOptions, setShowGenOptions] = useState(false);

  // Use ref so startTime doesn't reset on re-render
  const startTime = useRef(Date.now());

  useEffect(() => {
    dataService.getPhrases().then(setPhrases);
  }, []);

  const handleNext = () => {
    if (currentIndex < phrases.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsFlipped(false);
      setWordInfo(null);
    } else {
      handleComplete();
    }
  };

  const handleComplete = async () => {
    const durationSeconds = Math.round((Date.now() - startTime.current) / 1000);
    toast.success('Phrases completed! Earned 30 XP');
    await handleModuleComplete('phrases', 30, durationSeconds);
    navigate('/session');
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setShowGenOptions(false);
    try {
      const results = await generatePhrases({
        keywords: topic,
        count: 5,
        style,
      });
      const newObjects = toPhrasesObjects(results).map(p => ({
        ...p,
        id: `phrase_${Date.now()}_${Math.random()}`,
        userId: 'local',
        createdAt: new Date(),
      }));
      await dataService.savePhrases(newObjects);
      // Add to front and jump to first new phrase
      setPhrases(prev => [...newObjects, ...prev]);
      setCurrentIndex(0);
      setIsFlipped(false);
      toast.success(`Generated 5 ${topic} phrases!`);
    } catch {
      toast.error('Failed to generate phrases');
    } finally {
      setIsGenerating(false);
    }
  };

  const loadPronunciation = async (phraseText: string) => {
    setIsLoadingPhonetics(true);
    try {
      const firstWord = phraseText.split(' ')[0];
      const info = await getWordInfo(firstWord);
      setWordInfo(info);
    } catch {
      toast.error("Couldn't load phonetic info");
    } finally {
      setIsLoadingPhonetics(false);
    }
  };

  if (phrases.length === 0) {
    return (
      <div className="mx-auto max-w-lg p-6 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <MessageCircle size={56} className="text-text-muted mb-5" />
        <h2 className="font-display text-2xl font-bold mb-2">No phrases yet!</h2>
        <p className="text-text-muted mb-6 max-w-sm text-sm">Generate phrases using AI to start practicing.</p>
        <div className="w-full space-y-3 mb-6">
          <select value={topic} onChange={e => setTopic(e.target.value)} className="w-full rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-3 text-sm text-text-primary outline-none focus:border-accent">
            {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={style} onChange={e => setStyle(e.target.value as any)} className="w-full rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-3 text-sm text-text-primary outline-none focus:border-accent">
            {STYLES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
        <Button onClick={handleGenerate} isLoading={isGenerating} size="lg">
          <RefreshCw size={18} className="mr-2" /> Generate Starter Pack
        </Button>
      </div>
    );
  }

  const activePhrase = phrases[currentIndex];
  // Clamp progress to 0-100%
  const progress = Math.round(((currentIndex + 1) / phrases.length) * 100);

  return (
    <div className="mx-auto max-w-lg p-4 lg:p-8">
      <header className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
          <MessageCircle size={24} />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Phrase Study</h1>
        <p className="text-text-muted text-sm mt-1">{currentIndex + 1} of {phrases.length}</p>
        {/* Compact progress bar */}
        <div className="mt-4 h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
          <div className="h-full bg-accent rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      </header>

      {/* 3D Flip Card — using inline styles for cross-browser 3D */}
      <div
        className="mb-6 cursor-pointer"
        style={{ perspective: '1000px' }}
        onClick={() => { setIsFlipped(!isFlipped); setWordInfo(null); }}
      >
        <div
          style={{
            position: 'relative',
            height: '220px',
            transformStyle: 'preserve-3d',
            transition: 'transform 0.5s ease',
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          }}
        >
          {/* Front face */}
          <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
            <Card className="h-full flex flex-col items-center justify-center p-6 text-center bg-bg-secondary hover:border-accent/40 transition-all">
              <Badge variant="accent" className="mb-3">{activePhrase.category}</Badge>
              <h2 className="font-display font-bold text-2xl sm:text-3xl mb-4 leading-tight">{activePhrase.phrase}</h2>
              <div className="text-xs text-text-muted flex items-center gap-1.5 mt-auto">
                <RotateCcw size={13} /> Tap to see usage
              </div>
            </Card>
          </div>

          {/* Back face */}
          <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <Card className="h-full flex flex-col items-center justify-center p-6 text-center bg-accent text-white">
              <h3 className="font-semibold text-base mb-3 text-white/70">Usage & Context</h3>
              <p className="text-white text-base sm:text-lg leading-relaxed">{activePhrase.usage}</p>
              <div className="mt-auto pt-3">
                <button
                  onClick={e => { e.stopPropagation(); loadPronunciation(activePhrase.phrase); }}
                  className="bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Volume2 size={13} />
                  {isLoadingPhonetics ? 'Loading…' : 'Phonetics'}
                </button>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {wordInfo && (
        <Card className="p-3 mb-5 bg-bg-tertiary/30 text-center">
          <p className="font-mono text-accent font-semibold text-sm">{wordInfo.phonetic}</p>
          <p className="text-xs italic text-text-muted mt-1">"{wordInfo.example}"</p>
        </Card>
      )}

      {/* Generate options panel */}
      {showGenOptions && (
        <Card className="p-4 mb-4 space-y-3 border-accent/30">
          <p className="text-xs font-bold uppercase tracking-widest text-text-muted">Generate Options</p>
          <select value={topic} onChange={e => setTopic(e.target.value)} className="w-full rounded-lg border border-bg-tertiary bg-bg-secondary px-3 py-2 text-sm outline-none focus:border-accent">
            {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={style} onChange={e => setStyle(e.target.value as any)} className="w-full rounded-lg border border-bg-tertiary bg-bg-secondary px-3 py-2 text-sm outline-none focus:border-accent">
            {STYLES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
          <Button size="sm" onClick={handleGenerate} isLoading={isGenerating} className="w-full">
            Generate 5 Phrases
          </Button>
        </Card>
      )}

      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setShowGenOptions(v => !v)}>
          <Settings2 size={15} className="mr-1.5" /> {showGenOptions ? 'Hide' : 'Generate More'}
        </Button>
        <div className="flex-1" />
        <Button size="lg" onClick={handleNext}>
          {currentIndex === phrases.length - 1 ? (
            <>Finish <Check size={16} className="ml-1.5" /></>
          ) : (
            <>Next <ArrowRight size={16} className="ml-1.5" /></>
          )}
        </Button>
      </div>
    </div>
  );
}
