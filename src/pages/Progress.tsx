import { useEffect, useState } from 'react';
import { BarChart2, Calendar, Target, Clock, Zap } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ActivityHeatmap } from '@/components/charts/ActivityHeatmap';
import { XPProgressBar } from '@/components/charts/XPProgressBar';
import { StreakCalendar } from '@/components/charts/StreakCalendar';
import { useProgressStore } from '@/store/useProgressStore';
import { getLevelInfo, type DailySession } from '@/types';
import { dataService } from '@/lib/dataService';
import { formatDurationWords } from '@/lib/utils';
import { format } from 'date-fns';

export function Progress() {
  const { progress } = useProgressStore();
  const [sessions, setSessions] = useState<DailySession[]>([]);

  useEffect(() => {
    dataService.getRecentSessions(365).then(setSessions);
  }, []);

  if (!progress) return null;

  const levelInfo = getLevelInfo(progress.totalXp);
  const activeDays = sessions.filter(s => s.xpEarned > 0).map(s => s.date);

  // Prepare heatmap data
  const heatmapData = sessions.map(s => {
    let level: 0 | 1 | 2 | 3 = 0;
    const len = s.completedModules.length;
    if (len === 1) level = 1;
    else if (len >= 2 && len <= 3) level = 2;
    else if (len === 4) level = 3;

    return {
      date: s.date,
      level,
      modules: len,
      xp: s.xpEarned,
    };
  });

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10">
        <h1 className="font-display flex items-center text-3xl font-bold tracking-tight text-text-primary gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-light text-accent">
            <BarChart2 size={22} />
          </div>
          Your Progress
        </h1>
        <p className="mt-2 text-text-muted">Track your English learning journey over time.</p>
      </header>

      {/* Main Stats Grid */}
      <div className="grid gap-6 md:grid-cols-4 mb-8">
        <Card className="p-6 md:col-span-2 bg-gradient-to-br from-bg-secondary to-bg-tertiary/30">
          <XPProgressBar 
            level={levelInfo.level} 
            currentXP={levelInfo.currentXP} 
            requiredXP={levelInfo.requiredXP}
            className="mb-0"
          />
          <p className="text-xs text-text-muted mt-4 font-medium flex items-center gap-1.5">
            <Zap size={14} className="text-accent" />
            Total Earned: <strong>{progress.totalXp} XP</strong>
          </p>
        </Card>
        
        <Card className="p-6 flex flex-col justify-center items-center text-center">
          <div className="h-12 w-12 rounded-full bg-warning-light text-warning flex items-center justify-center mb-3">
            <Target size={24} />
          </div>
          <span className="font-display font-bold text-3xl leading-none mb-1">{progress.totalSessionsCompleted}</span>
          <span className="text-xs text-text-muted font-semibold uppercase tracking-wider">Sessions</span>
        </Card>

        <Card className="p-6 flex flex-col justify-center items-center text-center">
          <div className="h-12 w-12 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center mb-3">
            <Clock size={24} />
          </div>
          <span className="font-display font-bold text-3xl leading-none mb-1">{Math.round(progress.totalMinutesPracticed / 60)}h</span>
          <span className="text-xs text-text-muted font-semibold uppercase tracking-wider">Total Time</span>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        {/* Calendar */}
        <div className="lg:col-span-1">
          <StreakCalendar activeDays={activeDays} />
          <Card className="mt-6 p-5">
            <h3 className="font-semibold text-sm text-text-muted mb-4 uppercase tracking-wider">Streak Details</h3>
            <div className="flex justify-between items-center mb-3 pb-3 border-b border-bg-tertiary">
              <span className="text-text-secondary">Current Streak</span>
              <span className="font-display font-bold text-accent text-xl">{progress.currentStreak} days</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-text-secondary">Longest Streak</span>
              <span className="font-display font-bold text-xl">{progress.longestStreak} days</span>
            </div>
          </Card>
        </div>

        {/* Heatmap & Recent */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6 overflow-hidden">
            <h3 className="font-display font-semibold text-lg mb-2 flex items-center gap-2">
              <Calendar size={18} className="text-accent" /> Contribution Activity
            </h3>
            <ActivityHeatmap data={heatmapData} days={180} />
          </Card>

          <Card className="p-6">
            <h3 className="font-display font-semibold text-lg mb-6">Recent Sessions</h3>
            {sessions.slice(0, 5).length > 0 ? (
              <div className="space-y-4">
                {sessions.slice(0, 5).map(s => (
                  <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-bg-tertiary/50">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 bg-bg-primary rounded-full flex items-center justify-center font-semibold text-xs border border-bg-tertiary">
                        {format(new Date(s.date), 'dd')}
                      </div>
                      <div>
                        <p className="font-medium">{format(new Date(s.date), 'MMMM d, yyyy')}</p>
                        <p className="text-xs text-text-muted">{s.completedModules.length} modules completed</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-accent">+{s.xpEarned} XP</p>
                      <p className="text-xs text-text-muted">{formatDurationWords(s.totalDurationSeconds)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-text-muted py-6">No recent sessions found.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
