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
    <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-10">
      <header className="mb-6 sm:mb-8">
        <h1 className="font-display flex items-center text-2xl sm:text-3xl font-bold tracking-tight text-text-primary gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent shrink-0">
            <BarChart2 size={20} />
          </div>
          Your Progress
        </h1>
        <p className="mt-1 text-text-muted text-sm">Track your English learning journey over time.</p>
      </header>

      {/* XP Bar — full width */}
      <Card className="p-4 sm:p-6 mb-4 bg-gradient-to-br from-bg-secondary to-bg-tertiary/30">
        <XPProgressBar
          level={levelInfo.level}
          currentXP={levelInfo.currentXP}
          requiredXP={levelInfo.requiredXP}
          className="mb-0"
        />
        <p className="text-xs text-text-muted mt-3 font-medium flex items-center gap-1">
          <Zap size={12} className="text-accent" />
          Total: <strong className="ml-1">{progress.totalXp} XP</strong>
        </p>
      </Card>

      {/* Stats row — 2 cols on mobile, 4 on sm+ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { icon: Target, color: 'bg-amber-500/10', iconColor: 'text-amber-500', value: progress.totalSessionsCompleted, label: 'Sessions' },
          { icon: Clock, color: 'bg-blue-500/10', iconColor: 'text-blue-500', value: `${Math.round(progress.totalMinutesPracticed / 60)}h`, label: 'Practice Time' },
          { icon: Zap, color: 'bg-success/10', iconColor: 'text-success', value: progress.currentStreak, label: 'Day Streak' },
          { icon: Calendar, color: 'bg-accent/10', iconColor: 'text-accent', value: progress.longestStreak, label: 'Best Streak' },
        ].map(({ icon: Icon, color, iconColor, value, label }) => (
          <Card key={label} className="p-3 sm:p-4 flex items-center gap-3">
            <div className={`h-9 w-9 rounded-full ${color} flex items-center justify-center shrink-0`}>
              <Icon size={17} className={iconColor} />
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-xl sm:text-2xl leading-none truncate">{value}</p>
              <p className="text-[10px] sm:text-xs text-text-muted mt-0.5 leading-tight">{label}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-6">
        {/* Calendar */}
        <div className="min-w-0 lg:col-span-1">
          <StreakCalendar activeDays={activeDays} />
        </div>

        {/* Heatmap */}
        <div className="min-w-0 lg:col-span-2">
          <Card className="h-full overflow-hidden p-4 sm:p-6">
            <h3 className="font-display font-semibold text-base mb-3 flex items-center gap-2">
              <Calendar size={16} className="text-accent" /> Activity Heatmap
            </h3>
            <ActivityHeatmap data={heatmapData} days={180} />
          </Card>
        </div>
      </div>

      {/* Recent Sessions */}
      <Card className="p-4 sm:p-6">
        <h3 className="font-display font-semibold text-base mb-4">Recent Sessions</h3>
        {sessions.slice(0, 5).length > 0 ? (
          <div className="space-y-3">
            {sessions.slice(0, 5).map(s => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-bg-tertiary/40 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 bg-bg-secondary rounded-full flex items-center justify-center font-bold text-xs border border-bg-tertiary shrink-0 text-text-primary">
                    {format(new Date(s.date), 'dd')}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{format(new Date(s.date), 'MMM d, yyyy')}</p>
                    <p className="text-xs text-text-muted">{s.completedModules.length} modules</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-sm text-accent">+{s.xpEarned} XP</p>
                  <p className="text-xs text-text-muted">{formatDurationWords(s.totalDurationSeconds)}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-text-muted py-8 text-sm">No sessions yet. Complete a practice session to see your history!</p>
        )}
      </Card>
    </div>
  );
}
