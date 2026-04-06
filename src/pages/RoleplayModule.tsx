import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap, Mic, PhoneOff, Check, RefreshCw,
  User, Bot, Clock, Target, Lightbulb, ChevronRight, Volume2,
  MessageSquare, Trophy, Star, Sparkles,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Toggle } from '@/components/ui/Toggle';
import { ROLEPLAY_SCENARIO_PACKS } from '@/constants';
import { GeminiLiveSession } from '@/lib/ai/geminiLive';
import { useSessionFlow } from '@/hooks/useSession';
import { useSessionStore } from '@/store/useSessionStore';
import type { RoleplayScenario, RoleplayMessage, RoleplayFeedback } from '@/types';
import { generateRoleplayFeedback, generateResponseHint } from '@/lib/ai/textTasks';
import { getAIConfig } from '@/lib/config';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    connecting: 'bg-warning animate-pulse',
    connected:  'bg-success animate-pulse',
    listening:  'bg-success animate-pulse',
    speaking:   'bg-accent animate-pulse',
    error:      'bg-danger',
    idle:       'bg-bg-tertiary',
    ended:      'bg-bg-tertiary',
  };
  const labels: Record<string, string> = {
    connecting: 'Connecting…',
    connected:  'Connected',
    listening:  'Listening',
    speaking:   'AI Speaking',
    error:      'Error',
    idle:       'Idle',
    ended:      'Ended',
  };
  return (
    <div className="flex items-center gap-2">
      <span className={cn('h-2 w-2 rounded-full', colors[status] ?? 'bg-bg-tertiary')} />
      <span className="text-xs font-semibold uppercase tracking-widest text-text-muted">
        {labels[status] ?? status}
      </span>
    </div>
  );
}

function CallTimer({ running }: { running: boolean }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    if (!running) { setSecs(0); return; }
    const id = setInterval(() => setSecs(s => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  return (
    <div className="flex items-center gap-1.5 text-text-muted text-xs font-mono">
      <Clock size={12} />
      {mm}:{ss}
    </div>
  );
}

function SoundBars({ active }: { active: boolean }) {
  return (
    <div className="flex items-end gap-[3px] h-8">
      {[0.4, 0.7, 1, 0.6, 0.85, 0.5, 0.75].map((h, i) => (
        <div
          key={i}
          className={cn(
            'w-1 rounded-full transition-all duration-300',
            active ? 'bg-accent' : 'bg-bg-tertiary'
          )}
          style={{
            height: active ? `${h * 100}%` : '20%',
            animationDelay: `${i * 80}ms`,
            animation: active ? `soundbar 0.8s ease-in-out ${i * 80}ms infinite alternate` : 'none',
          }}
        />
      ))}
    </div>
  );
}


// ─── Difficulty badge variant map ─────────────────────────────────────────────
const difficultyVariant: Record<string, 'success' | 'warning' | 'danger'> = {
  beginner: 'success',
  intermediate: 'warning',
  advanced: 'danger',
};

// ─── Main Component ───────────────────────────────────────────────────────────

export function RoleplayModule() {
  const navigate = useNavigate();
  const { handleModuleComplete } = useSessionFlow();
  const { session: dailySession } = useSessionStore();

  const [activeScenario, setActiveScenario] = useState<RoleplayScenario | null>(null);
  const [callState, setCallState] = useState<'idle' | 'lobby' | 'active'>('idle');
  const [session, setSession] = useState<GeminiLiveSession | null>(null);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'listening' | 'speaking' | 'error' | 'ended'>('idle');
  const [messages, setMessages] = useState<RoleplayMessage[]>([]);
  const [liveAiText, setLiveAiText] = useState('');
  const [feedback, setFeedback] = useState<RoleplayFeedback | null>(null);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);
  const [selectedPack, setSelectedPack] = useState<string | null>(null);

  // Hint system
  const hintConfig = getAIConfig();
  const [hintEnabled, setHintEnabled] = useState(hintConfig.hintEnabled);
  const [currentHint, setCurrentHint] = useState<string | null>(null);
  const [isFetchingHint, setIsFetchingHint] = useState(false);
  const hintAbortRef = useRef<AbortController | null>(null);

  // Mobile context modal
  const [showContextModal, setShowContextModal] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveAiText]);

  const isCallActive = status === 'connected' || status === 'listening' || status === 'speaking';

  // Step 1: select scenario → enter lobby (no connection yet)
  const selectScenario = useCallback((scenario: RoleplayScenario) => {
    setActiveScenario(scenario);
    setCallState('lobby');
    setMessages([]);
    setLiveAiText('');
    setFeedback(null);
    setStatus('idle');
  }, []);

  // Step 2: user clicks "Start Call" → actually connect
  const beginCall = useCallback(async (scenario: RoleplayScenario) => {
    setCallState('active');

    const geminiSession = new GeminiLiveSession(scenario, {
      onStatusChange: (s) => setStatus(s as any),
      onTranscript: (text, role) => {
        if (role === 'ai') {
          setLiveAiText(text);
        } else {
          // User spoke — clear the hint
          setCurrentHint(null);
          setIsFetchingHint(false);
          setMessages(prev => {
            const last = prev[prev.length - 1];
            if (last?.role === 'user') {
              return [...prev.slice(0, -1), { ...last, text, timestamp: new Date() }];
            }
            return [...prev, { id: Date.now().toString(), text, role, timestamp: new Date() }];
          });
          setLiveAiText('');
        }
      },
      onAudioData: () => {},
      onError: (e) => {
        toast.error(e.message, { duration: 6000 });
        setCallState('lobby');
        setStatus('idle');
        setSession(null);
      },
    });

    try {
      await geminiSession.connect();
      setSession(geminiSession);
    } catch (e: any) {
      toast.error(`Failed to start session: ${e.message || 'Unknown error'}`);
      setCallState('lobby');
      setStatus('idle');
    }
  }, []);

  // Commit the live AI text into messages when the turn completes
  const prevStatus = useRef(status);
  useEffect(() => {
    if (prevStatus.current === 'speaking' && status === 'listening') {
      if (liveAiText.trim()) {
        const committedMessages = [
          ...messages,
          { id: Date.now().toString(), role: 'ai' as const, text: liveAiText.trim(), timestamp: new Date() },
        ];
        setMessages(committedMessages);
        setLiveAiText('');

        // Fetch response hint after AI finishes speaking
        if (hintEnabled && activeScenario) {
          setCurrentHint(null);
          setIsFetchingHint(true);
          hintAbortRef.current?.abort();
          generateResponseHint(committedMessages, activeScenario)
            .then(hint => { if (hint) setCurrentHint(hint); })
            .catch(() => { /* silent fail */ })
            .finally(() => setIsFetchingHint(false));
        }
      }
    }
    prevStatus.current = status;
  }, [status, liveAiText, hintEnabled, activeScenario]);

  const endSession = useCallback(async () => {
    if (!session) return;
    await session.disconnect();
    setSession(null);
    setStatus('idle');
    setCallState('idle');
    const capturedText = liveAiText;
    setLiveAiText('');

    setIsGeneratingFeedback(true);
    try {
      const allMessages = [...messages];
      if (capturedText.trim()) {
        allMessages.push({ id: 'final', role: 'ai', text: capturedText.trim(), timestamp: new Date() });
      }
      const fb = await generateRoleplayFeedback(allMessages, activeScenario!.context);
      setFeedback(fb);
    } catch {
      toast.error('Failed to generate feedback');
    } finally {
      setIsGeneratingFeedback(false);
    }
  }, [session, messages, liveAiText, activeScenario]);

  const finishModule = async () => {
    if (!feedback || !activeScenario) return;
    const totalXp = feedback.xpEarned + feedback.bonusXp;
    const msg = feedback.bonusXp > 0
      ? `Roleplay complete! +${feedback.xpEarned} XP + ${feedback.bonusXp} bonus XP! 🎉`
      : `Roleplay complete! +${totalXp} XP`;
    toast.success(msg);

    // Save best score per scenario to localStorage
    const prevBest = parseInt(localStorage.getItem(`roleplay_best_${activeScenario.id}`) || '0');
    if (feedback.overallScore > prevBest) {
      localStorage.setItem(`roleplay_best_${activeScenario.id}`, String(feedback.overallScore));
    }

    await handleModuleComplete('roleplay', totalXp, feedback.durationSeconds);
    navigate('/session');
  };


  // ── Feedback View ─────────────────────────────────────────────────────────
  if (isGeneratingFeedback) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-4 border-accent/20 animate-ping" />
          <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center">
            <MessageSquare size={28} className="text-accent" />
          </div>
        </div>
        <p className="font-display text-xl font-semibold text-text-primary">Analyzing your conversation…</p>
        <p className="text-text-muted text-sm">This takes a few seconds</p>
      </div>
    );
  }

  if (feedback) {
    const totalXp = feedback.xpEarned + feedback.bonusXp;
    const scoreColor = (s: number) => s >= 8 ? 'text-success' : s >= 6 ? 'text-warning' : 'text-danger';
    const barColor = (s: number) => s >= 8 ? 'bg-success' : s >= 6 ? 'bg-warning' : 'bg-danger';

    const ScoreBar = ({ label, score, description }: { label: string; score: number; description: string }) => (
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <div>
            <span className="text-sm font-semibold text-text-primary">{label}</span>
            <span className="text-xs text-text-muted ml-2">{description}</span>
          </div>
          <span className={cn('text-base font-bold font-display tabular-nums', scoreColor(score))}>
            {score}<span className="text-text-muted text-xs font-normal">/10</span>
          </span>
        </div>
        <div className="h-2.5 bg-bg-tertiary rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-700', barColor(score))}
            style={{ width: `${score * 10}%` }}
          />
        </div>
      </div>
    );

    return (
      <div className="mx-auto max-w-4xl p-6 lg:p-10 animate-fade-in-up">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mx-auto mb-4 w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center">
            <Trophy size={36} className="text-accent" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Session Analysis</h1>
          <p className="mt-2 text-text-muted max-w-md mx-auto">{feedback.encouragement}</p>
        </div>

        {/* XP Award Banner */}
        <div className={cn(
          'rounded-2xl p-5 mb-8 flex items-center justify-between',
          feedback.bonusXp > 0
            ? 'bg-accent/10 border border-accent/30'
            : 'bg-bg-secondary border border-bg-tertiary'
        )}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
              <Star size={24} className="text-accent" />
            </div>
            <div>
              <p className="font-display font-bold text-xl">
                +{totalXp} XP Earned
              </p>
              <p className="text-sm text-text-muted">
                {feedback.bonusXp > 0
                  ? `Base ${feedback.xpEarned} XP + ${feedback.bonusXp} bonus XP for exceptional performance! 🎉`
                  : `Based on your overall score of ${feedback.overallScore}/10`}
              </p>
            </div>
          </div>
          <div className="text-right">
            <div className={cn('text-3xl font-display font-bold', scoreColor(feedback.overallScore))}>
              {feedback.overallScore}<span className="text-lg text-text-muted">/10</span>
            </div>
            <div className="text-xs text-text-muted">Overall</div>
          </div>
        </div>

        {/* Score Bars */}
        <Card className="p-6 mb-6">
          <h3 className="font-display font-semibold text-base mb-5 flex items-center gap-2">
            <Target size={16} className="text-accent" /> Performance Breakdown
          </h3>
          <div className="space-y-5">
            <ScoreBar label="Grammar" score={feedback.grammarScore} description="Accuracy, tenses, sentence structure" />
            <ScoreBar label="Vocabulary" score={feedback.vocabularyScore} description="Word range, idioms, naturalness" />
            <ScoreBar label="Coherence" score={feedback.coherenceScore} description="Flow, relevance, organization" />
            <div className="pt-2 border-t border-bg-tertiary">
              <ScoreBar label="Overall" score={feedback.overallScore} description="Holistic performance score" />
            </div>
          </div>
        </Card>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: 'Duration', value: `${Math.max(1, Math.round(feedback.durationSeconds / 60))}m`, icon: Clock },
            { label: 'Your Turns', value: String(feedback.turnCount), icon: MessageSquare },
            { label: 'XP Earned', value: `+${totalXp}`, icon: Zap },
          ].map(({ label, value, icon: Icon }) => (
            <Card key={label} className="p-4 text-center">
              <Icon size={18} className="text-accent mx-auto mb-2" />
              <div className="font-display text-2xl font-bold">{value}</div>
              <div className="text-xs text-text-muted mt-1">{label}</div>
            </Card>
          ))}
        </div>

        {/* Strengths & Improvements */}
        <div className="grid gap-4 md:grid-cols-2 mb-6">
          <Card className="p-5 border-success/30 bg-success/5">
            <h3 className="font-semibold text-sm text-success mb-3 flex items-center gap-2">
              <Check size={15} /> Strengths
            </h3>
            <ul className="space-y-2">
              {feedback.strengths.map((s, i) => (
                <li key={i} className="text-sm flex gap-2 text-text-secondary leading-relaxed">
                  <span className="text-success shrink-0 mt-0.5">✓</span>{s}
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5 border-warning/30 bg-warning/5">
            <h3 className="font-semibold text-sm text-warning mb-3 flex items-center gap-2">
              <RefreshCw size={15} /> Areas to Improve
            </h3>
            <ul className="space-y-2">
              {feedback.improvements.map((s, i) => (
                <li key={i} className="text-sm flex gap-2 text-text-secondary leading-relaxed">
                  <span className="text-warning shrink-0 mt-0.5">→</span>{s}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Better Phrases */}
        {feedback.betterPhrases.length > 0 && (
          <Card className="p-5 mb-8">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Lightbulb size={15} className="text-accent" /> Better Expressions
            </h3>
            <div className="space-y-3">
              {feedback.betterPhrases.map((phrase, i) => (
                <div key={i} className="grid grid-cols-2 gap-4 text-sm p-3 rounded-xl bg-bg-primary border border-bg-tertiary">
                  <div>
                    <span className="text-xs text-text-muted block mb-1 font-medium uppercase tracking-wide">You said</span>
                    <span className="text-danger">"{phrase.used}"</span>
                  </div>
                  <div>
                    <span className="text-xs text-text-muted block mb-1 font-medium uppercase tracking-wide">Better</span>
                    <span className="text-success font-medium">"{phrase.better}"</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div className="flex gap-3 justify-center">
          <Button variant="secondary" onClick={() => { setFeedback(null); setActiveScenario(null); setCallState('idle'); }}>
            Try Another
          </Button>
          <Button size="lg" onClick={finishModule}>
            Collect +{totalXp} XP
          </Button>
        </div>
      </div>
    );
  }


  // ── Context Panel (shared between lobby + active on mobile) ───────────────
  const ContextPanel = ({ scenario }: { scenario: RoleplayScenario }) => (
    <div className="flex flex-col overflow-y-auto h-full">
      <div className="p-5 text-center border-b border-bg-tertiary">
        <div className={cn(
          'w-16 h-16 rounded-full mx-auto flex items-center justify-center',
          status === 'speaking' ? 'bg-accent ring-4 ring-accent/30 animate-pulse' : 'bg-bg-tertiary'
        )}>
          <Bot size={28} className={status === 'speaking' ? 'text-white' : 'text-text-secondary'} />
        </div>
        <p className="font-display font-semibold text-sm mt-2">{scenario.aiRole}</p>
        <p className="text-xs text-text-muted">AI Character</p>
        {callState === 'active' && (
          <div className="flex items-center gap-3 mt-3 justify-center">
            <div className={cn('w-8 h-8 rounded-full flex items-center justify-center', status === 'listening' ? 'bg-success/20 ring-2 ring-success' : 'bg-bg-tertiary')}>
              <User size={14} className={status === 'listening' ? 'text-success' : 'text-text-muted'} />
            </div>
            <p className="text-xs font-medium text-text-secondary">{scenario.userRole} (You)</p>
          </div>
        )}
      </div>
      <div className="p-4 border-b border-bg-tertiary">
        <div className="flex items-center gap-2 mb-1.5">
          <Target size={12} className="text-accent" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Goal</span>
        </div>
        <p className="text-xs text-text-secondary leading-relaxed">{scenario.goal}</p>
      </div>
      <div className="p-4 border-b border-bg-tertiary">
        <div className="flex items-center gap-2 mb-1.5">
          <MessageSquare size={12} className="text-accent" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Context</span>
        </div>
        <p className="text-xs text-text-secondary leading-relaxed">{scenario.context}</p>
      </div>
      {scenario.tips && scenario.tips.length > 0 && (
        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb size={12} className="text-accent" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Tips</span>
          </div>
          <ul className="space-y-1.5">
            {scenario.tips.map((tip, i) => (
              <li key={i} className="text-xs text-text-secondary flex gap-2 leading-relaxed">
                <span className="text-accent shrink-0 mt-0.5">•</span>{tip}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  // ── Lobby View ────────────────────────────────────────────────────────────
  if (activeScenario && callState === 'lobby') {
    return (
      <div className="h-[calc(100vh-64px)] flex flex-col overflow-hidden animate-fade-in-up">
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-bg-tertiary bg-bg-secondary/80 backdrop-blur shrink-0">
          <button
            onClick={() => { setActiveScenario(null); setCallState('idle'); }}
            className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors"
          >
            <ChevronRight size={14} className="rotate-180" /> Back
          </button>
          <h2 className="font-display font-bold text-sm truncate mx-4 flex-1 text-center">{activeScenario.title}</h2>
          <Badge variant={difficultyVariant[activeScenario.difficulty] ?? 'default'} className="capitalize shrink-0">
            {activeScenario.difficulty}
          </Badge>
        </div>

        {/* Body: desktop=two-panel, mobile=stacked */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left context panel — hidden on mobile (shown in modal instead) */}
          <div className="hidden md:flex w-72 shrink-0 border-r border-bg-tertiary bg-bg-secondary flex-col">
            <ContextPanel scenario={activeScenario} />
          </div>

          {/* Right panel — start call */}
          <div className="flex-1 flex flex-col items-center justify-center bg-bg-primary gap-6 p-6 overflow-y-auto">
            {/* Mobile: show context inline as card */}
            <div className="md:hidden w-full max-w-sm">
              <div className="rounded-2xl bg-bg-secondary border border-bg-tertiary p-4 text-sm space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Goal</span>
                  <p className="text-text-secondary mt-0.5 text-xs leading-relaxed">{activeScenario.goal}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Context</span>
                  <p className="text-text-secondary mt-0.5 text-xs leading-relaxed">{activeScenario.context}</p>
                </div>
              </div>
            </div>

            <div className="text-center max-w-xs">
              <h2 className="font-display text-xl font-bold mb-1">{activeScenario.title}</h2>
              <p className="text-text-muted text-sm">
                You play <span className="font-semibold text-text-primary">{activeScenario.userRole}</span> speaking with an AI <span className="font-semibold text-text-primary">{activeScenario.aiRole}</span>.
              </p>
            </div>

            {/* Start button */}
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-success/20 animate-ping scale-125" />
              <button
                onClick={() => beginCall(activeScenario)}
                className="relative w-20 h-20 md:w-24 md:h-24 rounded-full bg-success text-white flex flex-col items-center justify-center gap-1 shadow-xl hover:bg-success/90 transition-all duration-200 active:scale-95"
              >
                <Mic size={24} />
                <span className="text-[9px] font-bold uppercase tracking-wider">Start</span>
              </button>
            </div>
            <p className="text-xs text-text-muted">Tap to start the live conversation</p>

            {/* Hint toggle */}
            {hintConfig.hintEnabled && (
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-bg-secondary border border-bg-tertiary w-full max-w-xs">
                <Sparkles size={15} className="text-accent shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Response Hints</p>
                  <p className="text-xs text-text-muted">AI suggestions after each turn</p>
                </div>
                <Toggle checked={hintEnabled} onChange={setHintEnabled} />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Active Call View ──────────────────────────────────────────────────────
  if (activeScenario && callState === 'active') {
    return (
      <div className="h-[calc(100vh-64px)] flex flex-col overflow-hidden animate-fade-in-up">
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-bg-tertiary bg-bg-secondary/80 backdrop-blur shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-accent/10 flex items-center justify-center">
              <Zap size={14} className="text-accent" />
            </div>
            <div>
              <h2 className="font-display font-bold text-xs leading-none">{activeScenario.title}</h2>
              <div className="mt-0.5"><StatusDot status={status} /></div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <CallTimer running={isCallActive} />
            {/* Mobile: floating context button */}
            <button
              onClick={() => setShowContextModal(true)}
              className="md:hidden flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-bg-tertiary text-text-muted text-xs hover:bg-accent/10 hover:text-accent transition-colors"
            >
              <Lightbulb size={12} /> Context
            </button>
            <Badge variant={difficultyVariant[activeScenario.difficulty] ?? 'default'} className="capitalize hidden sm:flex">
              {activeScenario.difficulty}
            </Badge>
          </div>
        </div>

        {/* Mobile context modal */}
        {showContextModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:hidden" onClick={() => setShowContextModal(false)}>
            <div className="w-full bg-bg-primary rounded-t-3xl max-h-[75vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-bg-tertiary">
                <h3 className="font-display font-bold">Scenario Context</h3>
                <button onClick={() => setShowContextModal(false)} className="text-text-muted hover:text-text-primary text-xl leading-none">×</button>
              </div>
              <ContextPanel scenario={activeScenario} />
            </div>
          </div>
        )}

        {/* Two-panel body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left panel: context — desktop only */}
          <div className="hidden md:flex w-72 shrink-0 border-r border-bg-tertiary bg-bg-secondary flex-col">
            {/* AI avatar */}
            <div className="p-5 text-center border-b border-bg-tertiary">
              <div className="relative inline-block">
                <div className={cn(
                  'w-16 h-16 rounded-full mx-auto flex items-center justify-center transition-all duration-500',
                  status === 'speaking' ? 'bg-accent shadow-lg shadow-accent/30 scale-110' : 'bg-bg-tertiary'
                )}>
                  <Bot size={28} className={status === 'speaking' ? 'text-white' : 'text-text-secondary'} />
                </div>
                {status === 'speaking' && (
                  <>
                    <div className="absolute inset-0 rounded-full border-2 border-accent animate-ping opacity-40" />
                    <div className="absolute inset-[-8px] rounded-full border border-accent/30 animate-ping opacity-20" style={{ animationDelay: '0.4s' }} />
                  </>
                )}
              </div>
              <p className="font-display font-semibold text-sm mt-2">{activeScenario.aiRole}</p>
              <p className="text-xs text-text-muted">AI Character</p>
              <div className="mt-2 flex justify-center">
                <SoundBars active={status === 'speaking'} />
              </div>
            </div>
            <div className="p-4 border-b border-bg-tertiary">
              <div className="flex items-center gap-3">
                <div className={cn('w-9 h-9 rounded-full flex items-center justify-center transition-all', status === 'listening' ? 'bg-success/20 ring-2 ring-success' : 'bg-bg-tertiary')}>
                  <User size={16} className={status === 'listening' ? 'text-success' : 'text-text-muted'} />
                </div>
                <div>
                  <p className="font-medium text-sm">{activeScenario.userRole}</p>
                  <p className="text-xs text-text-muted">You</p>
                </div>
                {status === 'listening' && (
                  <div className="ml-auto flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-success animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-success animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-success animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                )}
              </div>
            </div>
            <div className="p-4 border-b border-bg-tertiary">
              <div className="flex items-center gap-2 mb-1.5">
                <Target size={12} className="text-accent" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Goal</span>
              </div>
              <p className="text-xs text-text-secondary leading-relaxed">{activeScenario.goal}</p>
            </div>
            <div className="p-4 border-b border-bg-tertiary">
              <div className="flex items-center gap-2 mb-1.5">
                <MessageSquare size={12} className="text-accent" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Context</span>
              </div>
              <p className="text-xs text-text-secondary leading-relaxed">{activeScenario.context}</p>
            </div>
            {activeScenario.tips && activeScenario.tips.length > 0 && (
              <div className="p-4 flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb size={12} className="text-accent" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Tips</span>
                </div>
                <ul className="space-y-1.5">
                  {activeScenario.tips.map((tip, i) => (
                    <li key={i} className="text-xs text-text-secondary flex gap-2 leading-relaxed">
                      <span className="text-accent shrink-0">•</span>{tip}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right panel: transcript + controls */}
          <div className="flex-1 flex flex-col overflow-hidden bg-bg-primary">
            {/* Transcript */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 custom-scrollbar">
              {messages.length === 0 && !liveAiText && (
                <div className="flex flex-col items-center justify-center h-full text-center gap-3 opacity-60">
                  <Volume2 size={28} className="text-text-muted" />
                  <div>
                    <p className="font-medium text-text-secondary text-sm">Conversation will appear here</p>
                    <p className="text-xs text-text-muted mt-1">
                      {status === 'connecting' ? 'Connecting to Gemini Live…' : 'Speak to start the conversation'}
                    </p>
                  </div>
                </div>
              )}

              {messages.map((msg, idx) => (
                <div key={idx} className={cn('flex gap-2.5 animate-fade-in-up', msg.role === 'user' ? 'flex-row-reverse' : 'flex-row')}>
                  <div className={cn('w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5', msg.role === 'user' ? 'bg-accent/20' : 'bg-bg-tertiary')}>
                    {msg.role === 'user' ? <User size={12} className="text-accent" /> : <Bot size={12} className="text-text-secondary" />}
                  </div>
                  <div className={cn(
                    'max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-accent text-white rounded-tr-sm'
                      : 'bg-bg-secondary border border-bg-tertiary text-text-primary rounded-tl-sm'
                  )}>
                    <span className={cn('text-[9px] font-bold uppercase tracking-widest block mb-0.5', msg.role === 'user' ? 'text-white/60' : 'text-text-muted')}>
                      {msg.role === 'user' ? 'You' : activeScenario.aiRole}
                    </span>
                    {msg.text}
                  </div>
                </div>
              ))}

              {/* Live AI streaming bubble */}
              {liveAiText && (
                <div className="flex gap-2.5 flex-row animate-fade-in-up">
                  <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center shrink-0 mt-0.5">
                    <Bot size={12} className="text-white" />
                  </div>
                  <div className="max-w-[80%] rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-sm leading-relaxed bg-accent/10 border border-accent/30 text-text-primary">
                    <span className="text-[9px] font-bold uppercase tracking-widest block mb-0.5 text-accent">{activeScenario.aiRole} · Live</span>
                    {liveAiText}
                    <span className="inline-block w-1 h-3.5 bg-accent ml-1 align-middle animate-pulse rounded-sm" />
                  </div>
                </div>
              )}

              {/* Response hint bubble */}
              {hintEnabled && (isFetchingHint || currentHint) && (
                <div className="flex gap-2.5 flex-row-reverse animate-fade-in-up">
                  <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles size={12} className="text-accent" />
                  </div>
                  <div className="max-w-[80%] rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-sm leading-relaxed border-2 border-dashed border-accent/40 bg-accent/5 text-text-secondary">
                    <span className="text-[9px] font-bold uppercase tracking-widest block mb-0.5 text-accent/70">💡 Suggested</span>
                    {isFetchingHint ? (
                      <span className="flex gap-1 items-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-accent/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-1.5 h-1.5 rounded-full bg-accent/40 animate-bounce" style={{ animationDelay: '300ms' }} />
                      </span>
                    ) : (
                      <span className="italic opacity-80">{currentHint}</span>
                    )}
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Bottom controls */}
            <div className="shrink-0 border-t border-bg-tertiary bg-bg-secondary/80 backdrop-blur p-4 md:p-5">
              <div className="flex items-center justify-center gap-6">
                <div className={cn('flex flex-col items-center gap-1.5 transition-opacity', status === 'listening' ? 'opacity-100' : 'opacity-30')}>
                  <div className={cn('w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all', status === 'listening' ? 'border-success bg-success/10' : 'border-bg-tertiary bg-bg-secondary')}>
                    <Mic size={16} className={status === 'listening' ? 'text-success' : 'text-text-muted'} />
                  </div>
                  <span className="text-[9px] text-text-muted font-medium">Mic</span>
                </div>
                <button
                  onClick={endSession}
                  disabled={status === 'connecting' || isGeneratingFeedback}
                  className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-danger text-white flex items-center justify-center shadow-lg hover:bg-danger/90 transition-all active:scale-90 disabled:opacity-50"
                >
                  <PhoneOff size={22} />
                </button>
                <div className={cn('flex flex-col items-center gap-1.5 transition-opacity', status === 'speaking' ? 'opacity-100' : 'opacity-30')}>
                  <div className={cn('w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all', status === 'speaking' ? 'border-accent bg-accent/10' : 'border-bg-tertiary bg-bg-secondary')}>
                    <Volume2 size={16} className={status === 'speaking' ? 'text-accent' : 'text-text-muted'} />
                  </div>
                  <span className="text-[9px] text-text-muted font-medium">AI</span>
                </div>
              </div>
              <p className="text-center text-[10px] text-text-muted mt-2">
                {status === 'connecting' ? 'Setting up…' : 'End call to get feedback'}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Scenario Selection (Home) ──────────────────────────────────────────────
  const visiblePacks = ROLEPLAY_SCENARIO_PACKS.filter(p => p.scenarios.length > 0);

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10 animate-fade-in-up">
      <header className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 text-accent shadow-sm">
          <Zap size={32} />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
          Live AI Roleplay
        </h1>
        <p className="mt-2 text-text-muted max-w-sm mx-auto">
          Real-time voice conversations with Gemini Live. Pick a scenario and start speaking.
        </p>
      </header>

      {/* Pack tabs */}
      <div className="flex gap-2 flex-wrap mb-8 justify-center">
        <button
          onClick={() => setSelectedPack(null)}
          className={cn(
            'px-4 py-2 rounded-full text-sm font-medium transition-all',
            selectedPack === null
              ? 'bg-accent text-white shadow-sm'
              : 'bg-bg-secondary text-text-secondary border border-bg-tertiary hover:border-accent'
          )}
        >
          All
        </button>
        {visiblePacks.map(pack => (
          <button
            key={pack.id}
            onClick={() => setSelectedPack(pack.id === selectedPack ? null : pack.id)}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-1.5',
              selectedPack === pack.id
                ? 'bg-accent text-white shadow-sm'
                : 'bg-bg-secondary text-text-secondary border border-bg-tertiary hover:border-accent'
            )}
          >
            <span>{pack.icon}</span> {pack.name}
          </button>
        ))}
      </div>

      {/* Scenario cards */}
      <div className="space-y-10">
        {visiblePacks
          .filter(p => selectedPack === null || p.id === selectedPack)
          .map(pack => {
            const scenarios = [...pack.scenarios].sort((a, b) => {
              const aScore = parseInt(localStorage.getItem(`roleplay_best_${a.id}`) || '0');
              const bScore = parseInt(localStorage.getItem(`roleplay_best_${b.id}`) || '0');
              // Uncompleted (0) sorts first
              return (aScore > 0 ? 1 : 0) - (bScore > 0 ? 1 : 0);
            });

            return (
              <div key={pack.id}>
                <div className="flex items-center gap-3 mb-5">
                  <span className="text-2xl">{pack.icon}</span>
                  <div>
                    <h2 className="font-display text-xl font-bold">{pack.name}</h2>
                    <p className="text-sm text-text-muted">{pack.description}</p>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {scenarios.map(scenario => {
                    const bestScore = parseInt(localStorage.getItem(`roleplay_best_${scenario.id}`) || '0');
                    const isDone = bestScore > 0;

                    return (
                      <button
                        key={scenario.id}
                        onClick={() => selectScenario(scenario)}
                        className={cn(
                          'group text-left rounded-2xl p-5 flex flex-col transition-all duration-200 active:scale-95',
                          isDone
                            ? 'bg-bg-secondary border border-success/30 hover:border-success/60 hover:shadow-md'
                            : 'bg-bg-secondary border border-bg-tertiary/50 hover:border-accent hover:shadow-md'
                        )}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-2">
                            <Badge variant={difficultyVariant[scenario.difficulty] ?? 'default'} className="capitalize">
                              {scenario.difficulty}
                            </Badge>
                            {isDone && (
                              <span className="flex items-center gap-1 text-[10px] font-bold text-success bg-success/10 px-2 py-0.5 rounded-full">
                                <Check size={9} /> {bestScore}/10
                              </span>
                            )}
                          </div>
                          <div className={cn(
                            'w-8 h-8 rounded-full flex items-center justify-center transition-colors',
                            isDone ? 'bg-success/10 group-hover:bg-success' : 'bg-bg-tertiary group-hover:bg-accent'
                          )}>
                            {isDone
                              ? <Check size={14} className="text-success group-hover:text-white transition-colors" />
                              : <Mic size={14} className="text-text-muted group-hover:text-white transition-colors" />
                            }
                          </div>
                        </div>
                        <h3 className={cn(
                          'font-display font-semibold text-base mb-1.5 transition-colors',
                          isDone ? 'group-hover:text-success' : 'group-hover:text-accent'
                        )}>
                          {scenario.title}
                        </h3>
                        <p className="text-sm text-text-muted mb-auto line-clamp-2">{scenario.context}</p>
                        <div className="mt-4 pt-3 border-t border-bg-tertiary flex items-center justify-between text-xs text-text-muted">
                          <div className="flex gap-3">
                            <span className="flex items-center gap-1"><User size={10} /> {scenario.userRole}</span>
                            <span className="flex items-center gap-1"><Bot size={10} /> {scenario.aiRole}</span>
                          </div>
                          <span className="flex items-center gap-1"><Clock size={10} /> {scenario.durationMinutes}m</span>
                        </div>
                        <div className={cn(
                          'mt-3 flex items-center gap-1 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity',
                          isDone ? 'text-success' : 'text-accent'
                        )}>
                          {isDone ? 'Play again' : 'Start conversation'} <ChevronRight size={12} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
