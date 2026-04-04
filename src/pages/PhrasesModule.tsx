import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Check, ArrowRight, RotateCcw, Plus, RefreshCw, Volume2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useSessionFlow } from '@/hooks/useSession';
import { dataService } from '@/lib/dataService';
import { getWordInfo, generatePhrases, toPhrasesObjects } from '@/lib/ai/textTasks';
import type { Phrase } from '@/types';
import { toast } from 'sonner';

export function PhrasesModule() {
  const navigate = useNavigate();
  const { handleModuleComplete } = useSessionFlow();
  
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [wordInfo, setWordInfo] = useState<{ phonetic: string; example: string } | null>(null);

  const startTime = Date.now();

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
    const durationSeconds = Math.round((Date.now() - startTime) / 1000);
    toast.success('Phrases completed! Earned 30 XP');
    await handleModuleComplete('phrases', 30, durationSeconds);
    navigate('/session');
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const results = await generatePhrases({
        keywords: 'travel and restaurants',
        count: 5,
        style: 'casual'
      });
      
      const newObjects = toPhrasesObjects(results).map(p => ({
        ...p,
        id: `phrase_${Date.now()}_${Math.random()}`,
        userId: 'local',
        createdAt: new Date(),
      }));
      
      await dataService.savePhrases(newObjects);
      setPhrases(prev => [...newObjects, ...prev]);
      toast.success('Generated 5 new phrases!');
    } catch (e) {
      toast.error('Failed to generate phrases');
    } finally {
      setIsGenerating(false);
    }
  };

  const loadPronunciation = async (phraseText: string) => {
    try {
      // Just taking the first word for simple phonetic demo
      const firstWord = phraseText.split(' ')[0];
      const info = await getWordInfo(firstWord);
      setWordInfo(info);
    } catch {
      toast.error("Couldn't load phonetic info");
    }
  };

  if (phrases.length === 0) {
    return (
      <div className="mx-auto max-w-5xl p-6 lg:p-10 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <MessageCircle size={64} className="text-text-muted mb-6" />
        <h2 className="font-display text-2xl font-bold mb-2">No phrases yet!</h2>
        <p className="text-text-muted mb-8 max-w-sm">Generate some phrases using AI or add them manually to start practicing.</p>
        <Button onClick={handleGenerate} isLoading={isGenerating} size="lg">
          <RefreshCw size={18} className="mr-2" /> Generate Starter Pack
        </Button>
      </div>
    );
  }

  const activePhrase = phrases[currentIndex];

  return (
    <div className="mx-auto max-w-2xl p-6 lg:p-10">
      <header className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 shadow-sm">
          <MessageCircle size={32} />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
          Phrase Study
        </h1>
        <div className="mt-6 flex items-center justify-center gap-2">
          {phrases.map((_, i) => (
            <div 
              key={i} 
              className={`h-2 rounded-full transition-all ${
                i < currentIndex ? 'bg-success w-6' : 
                i === currentIndex ? 'bg-accent w-8' : 
                'bg-bg-tertiary w-4'
              }`}
            />
          ))}
        </div>
      </header>

      <div className="perspective-1000 mb-8" onClick={() => setIsFlipped(!isFlipped)}>
        <div className={`relative h-64 w-full transition-transform duration-500 transform-style-3d cursor-pointer ${isFlipped ? 'rotate-y-180' : ''}`}>
          
          {/* Front */}
          <Card className="absolute inset-0 backface-hidden flex flex-col items-center justify-center p-8 text-center bg-bg-secondary hover:border-accent/40 hover:shadow-md transition-all">
            <Badge variant="accent" className="absolute top-4 left-4">{activePhrase.category}</Badge>
            <h2 className="font-display font-bold text-3xl mb-4">{activePhrase.phrase}</h2>
            <div className="text-sm text-text-muted mt-auto flex items-center gap-2">
              <RotateCcw size={16} /> Tap to flip for usage
            </div>
          </Card>

          {/* Back */}
          <Card className="absolute inset-0 backface-hidden flex flex-col items-center justify-center p-8 text-center rotate-y-180 bg-accent text-white">
            <h3 className="font-semibold text-xl mb-4">Usage & Context</h3>
            <p className="text-white/90 text-lg">{activePhrase.usage}</p>
            
            <div className="mt-auto pt-4 flex gap-2">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  loadPronunciation(activePhrase.phrase);
                }} 
                className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-colors"
              >
                <Volume2 size={16} className="mr-2" /> Phonetics
              </button>
            </div>
          </Card>

        </div>
      </div>

      {wordInfo && isFlipped && (
        <Card className="p-4 mb-8 bg-bg-tertiary/30 animate-fade-in text-center">
          <p className="font-mono text-accent font-semibold mb-2">{wordInfo.phonetic}</p>
          <p className="text-sm italic text-text-muted">"{wordInfo.example}"</p>
        </Card>
      )}

      <div className="flex justify-between items-center">
        <Button variant="ghost" onClick={handleGenerate} isLoading={isGenerating}>
          <Plus size={18} className="mr-2" /> Add More
        </Button>

        <Button size="lg" onClick={handleNext}>
          {currentIndex === phrases.length - 1 ? (
            <>Finish <Check size={18} className="ml-2" /></>
          ) : (
            <>Next <ArrowRight size={18} className="ml-2" /></>
          )}
        </Button>
      </div>
    </div>
  );
}
