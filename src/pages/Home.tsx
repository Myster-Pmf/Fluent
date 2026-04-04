import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Target, Headphones, BookOpen, MessageCircle, Zap, Flame, Calendar, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { useProgressStore } from '@/store/useProgressStore';
import { useSessionStore } from '@/store/useSessionStore';
import { XPProgressBar } from '@/components/charts/XPProgressBar';
import { CompletionRing } from '@/components/charts/CompletionRing';
import { getLevelInfo } from '@/types';
import { getGreeting, formatDurationWords, getStreakStatus } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

export function Home() {
  const { user } = useAppStore();
  const { progress } = useProgressStore();
  const { session } = useSessionStore();

  const levelInfo = progress ? getLevelInfo(progress.totalXp) : { level: 1, currentXP: 0, requiredXP: 100 };
  const streakStatus = getStreakStatus(progress?.lastSessionDate);

  const MODULES = [
    { title: 'Podcast Shadowing', icon: Headphones, path: '/podcast',  desc: 'Practice along with native speakers', color: 'bg-blue-500/10 text-blue-500' },
    { title: 'Passage Recitation', icon: BookOpen, path: '/passages', desc: 'Read passages aloud for feedback', color: 'bg-emerald-500/10 text-emerald-500' },
    { title: 'Phrase Study', icon: MessageCircle, path: '/phrases', desc: 'Master common conversational phrases', color: 'bg-amber-500/10 text-amber-500' },
    { title: 'AI Roleplay', icon: Zap, path: '/roleplay', desc: 'Have real-time conversations with AI', color: 'bg-accent/10 text-accent' },
  ];

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10">
        <h1 className="font-display flex flex-wrap text-4xl font-bold tracking-tight text-text-primary gap-2">
          <span>{getGreeting()},</span> 
          <span className="text-accent">{user?.displayName || 'Speaker'}</span>
        </h1>
        <p className="mt-2 text-text-muted">Ready for your daily practice?</p>
      </header>
      
      {/* Top Stats Overview */}
      <div className="mb-10 grid gap-6 md:grid-cols-12">
        <Card className="md:col-span-8 p-6 flex flex-col md:flex-row items-center gap-6" variant="elevated">
          <div className="flex-1 w-full space-y-6">
            <div>
              <h3 className="font-display text-xl font-semibold mb-1">Your Progress</h3>
              <p className="text-sm text-text-muted">Keep practicing to reach the next level</p>
            </div>
            {progress && (
              <XPProgressBar 
                level={levelInfo.level} 
                currentXP={levelInfo.currentXP} 
                requiredXP={levelInfo.requiredXP} 
              />
            )}
          </div>
          
          <div className="h-full w-[1px] bg-bg-tertiary hidden md:block" />
          
          <div className="flex w-full md:w-auto items-center justify-around md:flex-col md:justify-center gap-4 px-4">
            <div className="text-center group">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Flame size={20} className={streakStatus === 'active' ? 'text-accent' : streakStatus === 'at-risk' ? 'text-warning' : 'text-text-muted'} />
                <span className="font-display text-2xl font-bold">{progress?.currentStreak || 0}</span>
              </div>
              <span className="text-xs text-text-muted uppercase tracking-wider font-semibold">Day Streak</span>
            </div>
            
            <div className="h-8 w-[1px] bg-bg-tertiary md:h-[1px] md:w-16" />
            
            <div className="text-center group">
              <div className="flex items-center justify-center gap-2 mb-1">
                <Calendar size={18} className="text-text-secondary" />
                <span className="font-display text-2xl font-bold">{progress?.totalSessionsCompleted || 0}</span>
              </div>
              <span className="text-xs text-text-muted uppercase tracking-wider font-semibold">Sessions</span>
            </div>
          </div>
        </Card>
        
        {/* Today's Goal */}
        <Card className="md:col-span-4 p-6 relative overflow-hidden group hover:border-accent/30 transition-colors" variant="elevated">
          <Link to="/session" className="absolute inset-0 z-10" aria-label="Go to today's session" />
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                <Target size={18} className="text-accent" />
                Daily Goal
              </h3>
              <p className="text-sm text-text-muted mt-1">
                {session?.completedModules.length === 4 
                  ? "You've completed your daily practice!"
                  : `${4 - (session?.completedModules.length || 0)} modules left today`
                }
              </p>
            </div>
            <div className="bg-bg-tertiary/50 p-2 rounded-full text-text-secondary group-hover:text-accent group-hover:bg-accent/10 transition-colors">
              <ChevronRight size={16} />
            </div>
          </div>
          
          <div className="flex justify-center">
            <CompletionRing percent={session?.completionPercent || 0} size={140} strokeWidth={12} />
          </div>
          
          {session && session.totalDurationSeconds > 0 && (
            <p className="text-center text-xs text-text-muted mt-4 font-medium">
              Time practicing: {formatDurationWords(session.totalDurationSeconds)}
            </p>
          )}
        </Card>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-display text-xl font-bold">Practice Modules</h2>
      </div>

      {/* Modules Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {MODULES.map((mod, i) => (
          <motion.div
            key={mod.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Link to={mod.path} className="block h-full group">
              <Card className="h-full flex flex-col p-5 group-hover:border-accent/40 group-hover:shadow-md transition-all duration-300">
                <div className={`mb-4 w-12 h-12 rounded-2xl flex items-center justify-center ${mod.color} group-hover:scale-110 transition-transform duration-300`}>
                  <mod.icon size={24} />
                </div>
                <h3 className="font-semibold text-text-primary text-lg mb-2">{mod.title}</h3>
                <p className="text-sm text-text-muted flex-1 leading-relaxed">{mod.desc}</p>
                <div className="mt-4 flex items-center text-xs font-semibold text-accent opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                  Start Practice <ChevronRight size={14} className="ml-1" />
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
