import { useState, useEffect } from 'react';
import { Trophy, Medal, Crown } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useAppStore } from '@/store/useAppStore';
import { dataService } from '@/lib/dataService';
import type { LeaderboardEntry, LeaderboardPeriod } from '@/types';
import { cn } from '@/lib/utils';

export function Leaderboard() {
  const { mode, user } = useAppStore();
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<{ rank: number; entry: LeaderboardEntry } | null>(null);

  useEffect(() => {
    // Only load from cloud if in cloud mode
    if (mode === 'cloud') {
      dataService.getLeaderboard(period, 0).then(setEntries).catch(() => setEntries([]));
      dataService.getMyRank(period).then(setMyRank).catch(() => setMyRank(null));
    } else {
      // Mock data for local mode display
      setEntries([
        { id: 'e1', userId: '1', username: 'sarah', displayName: 'Sarah M.', totalXp: 4500, currentStreak: 5, rank: 1, level: 12 },
        { id: 'e2', userId: '2', username: 'david', displayName: 'David K.', totalXp: 4200, currentStreak: 3, rank: 2, level: 10 },
        { id: 'e3', userId: '3', username: 'local_user', displayName: 'Local User (You)', totalXp: 3100, currentStreak: 12, rank: 3, level: 8 },
        { id: 'e4', userId: '4', username: 'elena', displayName: 'Elena G.', totalXp: 2800, currentStreak: 2, rank: 4, level: 7 },
        { id: 'e5', userId: '5', username: 'michael', displayName: 'Michael B.', totalXp: 1500, currentStreak: 1, rank: 5, level: 5 },
      ]);
      setMyRank({ rank: 3, entry: { id: 'e3', userId: '3', username: 'local_user', displayName: 'Local User (You)', totalXp: 3100, currentStreak: 12, rank: 3, level: 8 } });
    }
  }, [mode, period]);

  const topThree = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <div className="mx-auto max-w-4xl p-6 lg:p-10">
      <header className="mb-10 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-warning-light text-warning shadow-sm">
          <Trophy size={32} />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
          Global Leaderboard
        </h1>
        <p className="mt-2 text-text-muted">Compete with other Fluent learners.</p>
        
        {mode === 'local' && (
          <div className="mt-4 inline-flex items-center rounded-lg bg-bg-tertiary px-3 py-1.5 text-xs font-medium text-text-muted">
            <span className="mr-2 h-2 w-2 rounded-full bg-warning"></span>
            Mock data (Cloud mode required for real rankings)
          </div>
        )}
      </header>

      {/* Tabs */}
      <div className="mb-10 flex justify-center">
        <div className="inline-flex rounded-xl bg-bg-secondary p-1 shadow-sm border border-bg-tertiary">
          {(['daily', 'weekly', 'all_time'] as const).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'rounded-lg px-6 py-2 text-sm font-semibold capitalize transition-all duration-200',
                period === p 
                  ? 'bg-bg-primary text-text-primary shadow-sm' 
                  : 'text-text-muted hover:text-text-primary'
              )}
            >
              {p.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <div className="mb-12 flex items-end justify-center gap-4 px-4 sm:gap-8">
          {/* 2nd Place */}
          {topThree[1] && (
            <div className="flex flex-col items-center animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
              <div className="relative mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-bg-tertiary border-4 border-bg-primary shadow-md">
                <span className="font-bold text-xl">{topThree[1].displayName[0]}</span>
                <div className="absolute -bottom-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-300 text-slate-700 shadow-sm">
                  <span className="text-xs font-bold font-mono">2</span>
                </div>
              </div>
              <div className="h-24 w-20 sm:w-28 rounded-t-xl bg-gradient-to-t from-slate-200/20 to-slate-200/5 border-t-4 border-slate-300 flex flex-col items-center justify-end pb-3 text-center">
                <p className="text-sm font-bold truncate w-full px-2">{topThree[1].displayName}</p>
                <p className="text-xs font-semibold text-accent mt-1">{topThree[1].totalXp} XP</p>
              </div>
            </div>
          )}

          {/* 1st Place */}
          {topThree[0] && (
            <div className="flex flex-col items-center z-10 animate-fade-in-up">
              <Crown className="text-warning mb-1" size={28} />
              <div className="relative mb-2 flex h-20 w-20 items-center justify-center rounded-full bg-warning-light text-warning-dark border-4 border-warning shadow-lg">
                <span className="font-bold text-2xl">{topThree[0].displayName[0]}</span>
                <div className="absolute -bottom-2 flex h-7 w-7 items-center justify-center rounded-full bg-warning text-white shadow-sm">
                  <span className="text-sm font-bold font-mono">1</span>
                </div>
              </div>
              <div className="h-32 w-24 sm:w-32 rounded-t-xl bg-gradient-to-t from-warning/20 to-warning/5 border-t-4 border-warning flex flex-col items-center justify-end pb-4 text-center shadow-[0_-10px_20px_-10px_rgba(251,191,36,0.3)]">
                <p className="text-base font-bold truncate w-full px-2">{topThree[0].displayName}</p>
                <p className="text-sm font-semibold text-warning-dark mt-1">{topThree[0].totalXp} XP</p>
              </div>
            </div>
          )}

          {/* 3rd Place */}
          {topThree[2] && (
            <div className="flex flex-col items-center animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              <div className="relative mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-bg-tertiary border-4 border-bg-primary shadow-md">
                <span className="font-bold text-xl">{topThree[2].displayName[0]}</span>
                <div className="absolute -bottom-2 flex h-6 w-6 items-center justify-center rounded-full bg-amber-700 text-amber-100 shadow-sm">
                  <span className="text-xs font-bold font-mono">3</span>
                </div>
              </div>
              <div className="h-20 w-20 sm:w-28 rounded-t-xl bg-gradient-to-t from-amber-700/20 to-amber-700/5 border-t-4 border-amber-700 flex flex-col items-center justify-end pb-2 text-center">
                <p className="text-sm font-bold truncate w-full px-2">{topThree[2].displayName}</p>
                <p className="text-xs font-semibold text-amber-700 mt-1">{topThree[2].totalXp} XP</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Your Rank Pin */}
      {myRank && myRank.rank > 3 && (
        <Card className="mb-6 p-4 flex items-center gap-4 bg-accent/5 border-accent">
          <div className="w-8 text-center font-mono font-bold text-accent">{myRank.rank}</div>
          <div className="h-10 w-10 rounded-full bg-accent text-white flex items-center justify-center font-bold">
            {myRank.entry.displayName[0]}
          </div>
          <div className="flex-1 font-bold">{myRank.entry.displayName} (You)</div>
          <Badge variant="accent">{myRank.entry.totalXp} XP</Badge>
        </Card>
      )}

      {/* The Rest of the List */}
      <Card className="overflow-hidden">
        <div className="divide-y divide-bg-tertiary">
          {rest.map((entry, idx) => {
            const rank = idx + 4;
            const isMe = entry.userId === user?.id || (mode === 'local' && entry.displayName.includes('You'));

            return (
              <div 
                key={rank} 
                className={cn(
                  "flex items-center gap-4 p-4 transition-colors hover:bg-bg-tertiary/30",
                  isMe && "bg-accent/[0.03]"
                )}
              >
                <div className="w-8 text-center font-mono font-medium text-text-muted">{rank}</div>
                <div className="h-10 w-10 rounded-full bg-bg-tertiary flex items-center justify-center font-bold text-text-secondary">
                  {entry.displayName[0]}
                </div>
                <div className="flex-1 font-medium flex items-center gap-2">
                  {entry.displayName}
                  {isMe && <Badge variant="accent" className="h-5 px-1.5 text-[10px]">YOU</Badge>}
                </div>
                <div className="font-semibold text-text-primary mr-2">
                  {entry.totalXp} <span className="text-xs text-text-muted font-normal">XP</span>
                </div>
              </div>
            );
          })}
          {rest.length === 0 && (
             <div className="p-8 text-center text-text-muted">No more entries to display</div>
          )}
        </div>
      </Card>
    </div>
  );
}
