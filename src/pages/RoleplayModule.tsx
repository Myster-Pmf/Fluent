import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap, Mic, Square, Check, RefreshCw, PhoneOff, Phone,
  User, Bot, Clock, Target, Lightbulb, ChevronRight, Volume2,
  MessageSquare, Trophy, Star,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ROLEPLAY_SCENARIO_PACKS } from '@/constants';
import { GeminiLiveSession } from '@/lib/ai/geminiLive';
import { useSessionFlow } from '@/hooks/useSession';
import type { RoleplayScenario, RoleplayMessage, RoleplayFeedback } from '@/types';
import { generateRoleplayFeedback } from '@/lib/ai/textTasks';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export function RoleplayModule() {
  const navigate = useNavigate();
  const { handleModuleComplete } = useSessionFlow();
  
  const [activeScenario, setActiveScenario] = useState<RoleplayScenario | null>(null);
  const [session, setSession] = useState<GeminiLiveSession | null>(null);
  
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'listening' | 'speaking' | 'error'>('idle');
  const [messages, setMessages] = useState<RoleplayMessage[]>([]);
  const [feedback, setFeedback] = useState<RoleplayFeedback | null>(null);
  const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false);

  // Audio viz
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  // Auto-scroll messages
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  const startSession = async (scenario: RoleplayScenario) => {
    setActiveScenario(scenario);
    setMessages([]);
    setFeedback(null);
    
    // We don't bother setting up a real input analyser in this quick version (the Gemini wrapper handles real mic sending).
    // The Waveform component will just flatline unless we explicitly hook it up to an AnalyserNode, which is fine for UI scaffolding.

    const geminiSession = new GeminiLiveSession(scenario, {
      onStatusChange: (s) => setStatus(s as any),
      onTranscript: (text, role) => {
        setMessages(prev => {
          // If the last message is the same role, replace it (live transcription update)
          const last = prev[prev.length - 1];
          if (last?.role === role) {
            return [...prev.slice(0, -1), { ...last, text, timestamp: new Date() }];
          }
          return [...prev, { id: Date.now().toString(), text, role, timestamp: new Date() }];
        });
      },
      onAudioData: () => {
        // Here we could update an analyser node if we wanted accurate AI playback visualization
      },
      onError: (e) => toast.error(`Connection error: ${e.message}`),
    });

    try {
      await geminiSession.connect();
      setSession(geminiSession);
    } catch (e: any) {
      toast.error(`Failed to start Gemini Live: ${e.message || 'Unknown error'}`);
      setStatus('idle');
      setActiveScenario(null);
    }
  };

  const endSession = async () => {
    if (session) {
      await session.disconnect();
      setSession(null);
      setStatus('idle');
      
      // Get feedback
      setIsGeneratingFeedback(true);
      try {
        const fb = await generateRoleplayFeedback(messages, activeScenario!.context);
        setFeedback(fb);
      } catch (e) {
        toast.error('Failed to generate feedback');
      } finally {
        setIsGeneratingFeedback(false);
      }
    }
  };

  const finishModule = async () => {
    if (!feedback) return;
    toast.success('Roleplay completed! Earned 80 XP');
    await handleModuleComplete('roleplay', 80, feedback.durationSeconds);
    navigate('/session');
  };

  if (feedback) {
    return (
      <div className="mx-auto max-w-4xl p-6 lg:p-10">
        <header className="mb-8 text-center">
          <Badge variant="success" className="mb-4 text-sm px-3 py-1">Score: {feedback.overallScore}/10</Badge>
          <h1 className="font-display text-3xl font-bold tracking-tight">Feedback</h1>
          <p className="mt-2 text-text-muted">{feedback.encouragement}</p>
        </header>

        <div className="grid gap-6 md:grid-cols-2 mb-8">
          <Card className="p-6 bg-success-light/20 border-success/20 w-full">
            <h3 className="font-semibold text-lg text-success mb-4 flex items-center gap-2">
              <Check size={20} /> Strengths
            </h3>
            <ul className="space-y-2">
              {feedback.strengths.map((s, i) => <li key={i} className="text-sm">• {s}</li>)}
            </ul>
          </Card>
          <Card className="p-6 bg-warning-light/20 border-warning/20">
            <h3 className="font-semibold text-lg text-warning mb-4 flex items-center gap-2">
              <RefreshCw size={20} /> Areas to Improve
            </h3>
            <ul className="space-y-2">
              {feedback.improvements.map((s, i) => <li key={i} className="text-sm">• {s}</li>)}
            </ul>
          </Card>
        </div>

        {feedback.betterPhrases.length > 0 && (
          <Card className="p-6 mb-8">
            <h3 className="font-semibold text-lg mb-4">Better Expressions</h3>
            <div className="space-y-4">
              {feedback.betterPhrases.map((phrase, i) => (
                <div key={i} className="grid grid-cols-2 gap-4 text-sm border-b border-bg-tertiary pb-3 last:border-0 last:pb-0">
                  <div>
                    <span className="text-xs text-text-muted block mb-1">You said:</span>
                    <span className="text-danger">"{phrase.used}"</span>
                  </div>
                  <div>
                    <span className="text-xs text-text-muted block mb-1">Better:</span>
                    <span className="text-success font-medium">"{phrase.better}"</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div className="flex justify-center">
          <Button size="lg" onClick={finishModule}>Complete Practice</Button>
        </div>
      </div>
    );
  }

  if (activeScenario) {
    return (
      <div className="mx-auto max-w-4xl p-6 lg:p-10 flex flex-col h-[calc(100vh-80px)]">
        <header className="mb-4 flex items-center justify-between shrink-0">
          <Button variant="ghost" onClick={endSession} disabled={status === 'connecting'} className="-ml-4 text-danger">
            End Call
          </Button>
          <div className="text-center">
            <h2 className="font-display font-bold leading-tight">{activeScenario.title}</h2>
            <span className="text-xs text-text-muted uppercase tracking-wider font-semibold">{status}</span>
          </div>
          <Badge variant="accent">{activeScenario.difficulty}</Badge>
        </header>

        {/* Live visualization placeholder area */}
        <Card className="mb-4 shrink-0 p-6 flex flex-col items-center justify-center bg-bg-secondary h-32 relative overflow-hidden">
          {/* Simple waveform graphic replacing real one since we don't have analyser node handy easily here */}
          <Waveform analyser={analyserRef.current} dataArray={dataArrayRef.current} isRecording={status === 'speaking' || status === 'listening'} height={60} />
          <div className="absolute top-4 left-4 text-xs font-semibold text-text-muted bg-bg-primary px-2 py-1 rounded">
            AI: {activeScenario.aiRole}
          </div>
          <div className="absolute top-4 right-4 text-xs font-semibold text-text-muted bg-bg-primary px-2 py-1 rounded">
            You: {activeScenario.userRole}
          </div>
        </Card>

        {/* Chat Transcript */}
        <div className="flex-1 overflow-y-auto mb-6 pr-2 space-y-4 custom-scrollbar">
          {messages.length === 0 && Array.from({length: 3}).map((_, i) => (
             <div key={i} className="h-10 w-full bg-bg-secondary rounded animate-pulse opacity-50" />
          ))}
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                msg.role === 'user' ? 'bg-accent text-white' : 'bg-bg-secondary text-text-primary border border-bg-tertiary'
              }`}>
                <p className="text-sm font-medium">{msg.text}</p>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Controls */}
        <div className="shrink-0 flex items-center justify-center pt-2 border-t border-bg-tertiary">
          <Button 
            variant="destructive" 
            size="icon" 
            className="w-16 h-16 rounded-full"
            onClick={endSession}
            disabled={status === 'connecting' || isGeneratingFeedback}
            isLoading={isGeneratingFeedback}
          >
            <Square fill="currentColor" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 text-accent shadow-sm">
          <Zap size={32} />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
          Live AI Roleplay
        </h1>
        <p className="mt-2 text-text-muted">Real-time voice conversations using Gemini Live.</p>
      </header>

      <div className="space-y-8">
        {ROLEPLAY_SCENARIO_PACKS.map(pack => (
          <div key={pack.id}>
            <h2 className="font-display text-xl font-bold mb-4">{pack.name}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pack.scenarios.map(scenario => (
                <Card 
                  key={scenario.id} 
                  className="flex flex-col p-5 hover:border-accent cursor-pointer group"
                  onClick={() => startSession(scenario)}
                >
                  <div className="flex justify-between items-start mb-3">
                    <Badge variant={scenario.difficulty as any}>{scenario.difficulty}</Badge>
                    <div className="bg-bg-tertiary p-1.5 rounded-full text-text-secondary group-hover:bg-accent group-hover:text-white transition-colors">
                      <Mic size={16} />
                    </div>
                  </div>
                  <h3 className="font-display font-semibold text-lg mb-2">{scenario.title}</h3>
                  <p className="text-sm text-text-muted mb-auto">{scenario.context}</p>
                  
                  <div className="mt-4 pt-3 border-t border-bg-tertiary text-xs font-medium text-text-secondary flex gap-2">
                    <span className="bg-bg-secondary px-2 py-1 rounded">You: {scenario.userRole}</span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
