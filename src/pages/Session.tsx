import { useNavigate } from 'react-router-dom';
import { Target, Headphones, BookOpen, MessageCircle, Zap, ArrowRight, Check } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useSessionFlow } from '@/hooks/useSession';
import type { ModuleType } from '@/types';
import { cn } from '@/lib/utils';
import { CompletionRing } from '@/components/charts/CompletionRing';

const MODULE_INFO: Record<ModuleType, { title: string; icon: any; path: string; desc: string }> = {
  podcast: { title: 'Podcast Shadowing', icon: Headphones, path: '/podcast', desc: 'Listen and repeat to improve natural rhythm.' },
  passage: { title: 'Passage Recitation', icon: BookOpen, path: '/passages', desc: 'Read aloud to check pronunciation.' },
  phrases: { title: 'Phrase Study', icon: MessageCircle, path: '/phrases', desc: 'Memorize useful conversational phrases.' },
  roleplay: { title: 'AI Roleplay', icon: Zap, path: '/roleplay', desc: 'Practice speaking in real-world scenarios.' },
};

export function Session() {
  const navigate = useNavigate();
  const { session, order, isComplete, nextModule } = useSessionFlow();

  if (!session) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <div className="w-10 h-10 rounded-full border-4 border-accent/20 border-t-accent animate-spin" />
      <p className="text-text-muted text-sm">Starting your session…</p>
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl p-6 lg:p-10">
      <header className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-light text-accent shadow-sm">
          <Target size={32} />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
          Today's Session
        </h1>
        <p className="mt-2 text-text-muted">
          {isComplete 
            ? "Fantastic! You've completed all your daily practice."
            : "Complete these 4 modules to finish your daily goal."}
        </p>
      </header>

      <div className="mb-12 flex justify-center">
        <CompletionRing percent={session.completionPercent} size={160} strokeWidth={14} />
      </div>

      <div className="mx-auto max-w-2xl space-y-4 relative">
        {/* Connecting line */}
        <div className="absolute left-10 top-8 bottom-8 w-0.5 bg-bg-tertiary z-0 hidden sm:block" />

        {order.map((mod, index) => {
          const isDone = session.completedModules.includes(mod);
          const isNext = mod === nextModule;
          const info = MODULE_INFO[mod];
          const Icon = info.icon;

          return (
            <Card 
              key={mod} 
              variant={isNext ? 'active' : 'standard'}
              className={cn(
                "relative z-10 flex flex-col sm:flex-row sm:items-center p-5 gap-5 transition-all",
                isDone && "bg-bg-primary border-bg-tertiary/40 opacity-75"
              )}
            >
              {/* Status Icon */}
              <div className={cn(
                "hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 border-bg-primary z-10 transition-colors",
                isDone ? "bg-success text-white" : isNext ? "bg-accent text-white" : "bg-bg-tertiary text-text-muted"
              )}>
                {isDone ? <Check size={18} /> : <span>{index + 1}</span>}
              </div>

              {/* Module Icon */}
              <div className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
                isDone ? "bg-bg-tertiary text-text-muted" : "bg-accent-light text-accent"
              )}>
                <Icon size={24} />
              </div>
              
              <div className="flex-1">
                <h3 className={cn("font-semibold text-lg", isDone ? "text-text-secondary" : "text-text-primary")}>
                  {info.title}
                </h3>
                <p className="text-sm text-text-muted mt-1">{info.desc}</p>
              </div>

              <div className="mt-4 sm:mt-0 flex shrink-0">
                {isDone ? (
                  <Button variant="ghost" disabled size="sm" className="w-full sm:w-auto text-success pointer-events-none opacity-100">
                    <Check size={16} className="mr-2" /> Completed
                  </Button>
                ) : (
                  <Button 
                    variant={isNext ? "primary" : "secondary"} 
                    onClick={() => navigate(info.path)}
                    className="w-full sm:w-auto shadow-none"
                  >
                    {isNext ? "Start Module" : "Practice"}
                    {isNext && <ArrowRight size={16} className="ml-2" />}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
