import { useEffect, useMemo, useState } from 'react';
import { Trophy, Crown, Globe, Info, Lock } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAppStore } from '@/store/useAppStore';
import { dataService } from '@/lib/dataService';
import type { LeaderboardEntry, LeaderboardPeriod, UserProgress } from '@/types';
import { cn } from '@/lib/utils';

const GLOBAL_LEADERBOARD_KEY = 'fluent_show_global_leaderboard';
const GLOBAL_LEADERBOARD_PROMPTED_KEY = 'fluent_show_global_leaderboard_prompted';

export function Leaderboard() {
  const { mode, user } = useAppStore();
  const isLocalMode = mode === 'local';

  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<{ rank: number; entry: LeaderboardEntry } | null>(null);
  const [localProgress, setLocalProgress] = useState<UserProgress | null>(null);
  const [showGlobalLeaderboard, setShowGlobalLeaderboard] = useState(
    () => localStorage.getItem(GLOBAL_LEADERBOARD_KEY) === 'true'
  );
  const [hasAnsweredGlobalPrompt, setHasAnsweredGlobalPrompt] = useState(
    () => localStorage.getItem(GLOBAL_LEADERBOARD_PROMPTED_KEY) === 'true'
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLocalMode) return;

    dataService.getProgress().then(setLocalProgress).catch(() => setLocalProgress(null));
  }, [isLocalMode]);

  useEffect(() => {
    let cancelled = false;

    const loadLeaderboard = async () => {
      setIsLoading(true);
      setError(null);

      try {
        if (isLocalMode) {
          setMyRank(null);

          if (!showGlobalLeaderboard) {
            setEntries([]);
            return;
          }

          const communityEntries = await dataService.getCommunityLeaderboard(period, 0);
          if (!cancelled) setEntries(communityEntries);
          return;
        }

        const [cloudEntries, cloudRank] = await Promise.all([
          dataService.getLeaderboard(period, 0),
          dataService.getMyRank(period),
        ]);

        if (cancelled) return;
        setEntries(cloudEntries);
        setMyRank(cloudRank);
      } catch (loadError) {
        if (!cancelled) {
          setEntries([]);
          setMyRank(null);
          setError(loadError instanceof Error ? loadError.message : 'Failed to load leaderboard');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadLeaderboard();

    return () => {
      cancelled = true;
    };
  }, [isLocalMode, period, showGlobalLeaderboard]);

  const handleGlobalLeaderboardChoice = (enabled: boolean) => {
    localStorage.setItem(GLOBAL_LEADERBOARD_PROMPTED_KEY, 'true');
    localStorage.setItem(GLOBAL_LEADERBOARD_KEY, String(enabled));
    setHasAnsweredGlobalPrompt(true);
    setShowGlobalLeaderboard(enabled);
    setError(null);
  };

  const localComparison = useMemo(() => {
    if (!isLocalMode || !showGlobalLeaderboard || !localProgress || entries.length === 0) {
      return null;
    }

    const higherEntries = entries.filter(
      (entry) =>
        entry.totalXp > localProgress.totalXp ||
        (entry.totalXp === localProgress.totalXp && entry.currentStreak >= localProgress.currentStreak)
    ).length;

    const estimatedRank = higherEntries + 1;

    return {
      estimatedRank,
      comparedCount: entries.length,
      totalXp: localProgress.totalXp,
      currentStreak: localProgress.currentStreak,
      withinVisibleList: estimatedRank <= entries.length,
    };
  }, [entries, isLocalMode, localProgress, showGlobalLeaderboard]);

  const topThree = entries.slice(0, 3);
  const rest = entries.slice(3);
  const canShowLeaderboard = !isLocalMode || showGlobalLeaderboard;

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-10">
      <header className="mb-8 text-center sm:mb-10">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-warning-light text-warning shadow-sm">
          <Trophy size={32} />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
          {isLocalMode ? 'Leaderboard' : 'Global Leaderboard'}
        </h1>
        <p className="mt-2 text-text-muted">
          {isLocalMode
            ? 'Optionally view the official community leaderboard while keeping your own data private on this device.'
            : 'Compete with other Fluent learners.'}
        </p>
      </header>

      {isLocalMode && !hasAnsweredGlobalPrompt && (
        <Card className="mb-6 border-accent/20 bg-accent/5 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2 text-accent">
                <Globe size={18} />
                <h2 className="font-display text-lg font-semibold text-text-primary">
                  Show global leaderboard from official app?
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-text-secondary">
                Fluent can fetch the official cloud leaderboard here for read-only comparison. Your local progress will stay in this browser and will not be pushed to the cloud app.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:w-52">
              <Button onClick={() => handleGlobalLeaderboardChoice(true)}>Show global leaderboard</Button>
              <Button variant="secondary" onClick={() => handleGlobalLeaderboardChoice(false)}>
                Keep local only
              </Button>
            </div>
          </div>
        </Card>
      )}

      {isLocalMode && hasAnsweredGlobalPrompt && (
        <Card className="mb-6 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                {showGlobalLeaderboard ? <Globe size={16} className="text-accent" /> : <Lock size={16} className="text-text-muted" />}
                {showGlobalLeaderboard ? 'Official community leaderboard enabled' : 'Global leaderboard hidden'}
              </div>
              <p className="mt-1 text-sm text-text-muted">
                We only fetch leaderboard data for display and compare it locally in your browser. Your local data is never uploaded from this screen.
              </p>
            </div>
            <Button
              variant={showGlobalLeaderboard ? 'secondary' : 'primary'}
              onClick={() => handleGlobalLeaderboardChoice(!showGlobalLeaderboard)}
              className="shrink-0"
            >
              {showGlobalLeaderboard ? 'Hide global leaderboard' : 'Show global leaderboard'}
            </Button>
          </div>
        </Card>
      )}

      {localComparison && (
        <Card className="mb-6 border-accent/20 bg-accent/5 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                <Info size={16} className="text-accent" />
                Local-only comparison
              </div>
              <p className="mt-1 text-sm text-text-muted">
                Your private progress is <strong>{localComparison.totalXp} XP</strong> with a <strong>{localComparison.currentStreak}-day streak</strong>.
                {' '}
                Based on the currently loaded community entries, you would place around <strong>#{localComparison.estimatedRank}</strong>
                {localComparison.withinVisibleList ? '' : ' just below the visible list'}.
              </p>
            </div>
            <Badge variant="accent">Private local compare</Badge>
          </div>
        </Card>
      )}

      {canShowLeaderboard && (
        <div className="mb-8 flex justify-center sm:mb-10">
          <div className="inline-flex rounded-xl border border-bg-tertiary bg-bg-secondary p-1 shadow-sm">
            {(['daily', 'weekly', 'all_time'] as const).map((tabPeriod) => (
              <button
                key={tabPeriod}
                onClick={() => setPeriod(tabPeriod)}
                className={cn(
                  'rounded-lg px-4 py-2 text-sm font-semibold capitalize transition-all duration-200 sm:px-6',
                  period === tabPeriod
                    ? 'bg-bg-primary text-text-primary shadow-sm'
                    : 'text-text-muted hover:text-text-primary'
                )}
              >
                {tabPeriod.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      )}

      {isLoading && canShowLeaderboard && (
        <Card className="p-8 text-center text-text-muted">Loading leaderboard…</Card>
      )}

      {!isLoading && error && canShowLeaderboard && (
        <Card className="mb-6 border-danger/20 bg-danger/5 p-5 text-center">
          <p className="text-sm text-danger">{error}</p>
        </Card>
      )}

      {!isLoading && !error && !canShowLeaderboard && hasAnsweredGlobalPrompt && (
        <Card className="p-8 text-center text-text-muted">
          Global leaderboard is hidden for this local build. You can enable it any time above.
        </Card>
      )}

      {!isLoading && !error && canShowLeaderboard && entries.length > 0 && (
        <>
          {topThree.length > 0 && (
            <div className="mb-12 flex items-end justify-center gap-4 px-2 sm:gap-8 sm:px-4">
              {topThree[1] && (
                <div className="animate-fade-in-up flex flex-col items-center" style={{ animationDelay: '0.1s' }}>
                  <div className="relative mb-2 flex h-16 w-16 items-center justify-center rounded-full border-4 border-bg-primary bg-bg-tertiary shadow-md">
                    <span className="text-xl font-bold">{topThree[1].displayName[0]}</span>
                    <div className="absolute -bottom-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-300 text-slate-700 shadow-sm">
                      <span className="font-mono text-xs font-bold">2</span>
                    </div>
                  </div>
                  <div className="flex h-24 w-20 flex-col items-center justify-end rounded-t-xl border-t-4 border-slate-300 bg-gradient-to-t from-slate-200/20 to-slate-200/5 pb-3 text-center sm:w-28">
                    <p className="w-full truncate px-2 text-sm font-bold">{topThree[1].displayName}</p>
                    <p className="mt-1 text-xs font-semibold text-accent">{topThree[1].totalXp} XP</p>
                  </div>
                </div>
              )}

              {topThree[0] && (
                <div className="z-10 flex animate-fade-in-up flex-col items-center">
                  <Crown className="mb-1 text-warning" size={28} />
                  <div className="relative mb-2 flex h-20 w-20 items-center justify-center rounded-full border-4 border-warning bg-warning-light text-warning-dark shadow-lg">
                    <span className="text-2xl font-bold">{topThree[0].displayName[0]}</span>
                    <div className="absolute -bottom-2 flex h-7 w-7 items-center justify-center rounded-full bg-warning text-white shadow-sm">
                      <span className="font-mono text-sm font-bold">1</span>
                    </div>
                  </div>
                  <div className="flex h-32 w-24 flex-col items-center justify-end rounded-t-xl border-t-4 border-warning bg-gradient-to-t from-warning/20 to-warning/5 pb-4 text-center shadow-[0_-10px_20px_-10px_rgba(251,191,36,0.3)] sm:w-32">
                    <p className="w-full truncate px-2 text-base font-bold">{topThree[0].displayName}</p>
                    <p className="mt-1 text-sm font-semibold text-warning-dark">{topThree[0].totalXp} XP</p>
                  </div>
                </div>
              )}

              {topThree[2] && (
                <div className="animate-fade-in-up flex flex-col items-center" style={{ animationDelay: '0.2s' }}>
                  <div className="relative mb-2 flex h-16 w-16 items-center justify-center rounded-full border-4 border-bg-primary bg-bg-tertiary shadow-md">
                    <span className="text-xl font-bold">{topThree[2].displayName[0]}</span>
                    <div className="absolute -bottom-2 flex h-6 w-6 items-center justify-center rounded-full bg-amber-700 text-amber-100 shadow-sm">
                      <span className="font-mono text-xs font-bold">3</span>
                    </div>
                  </div>
                  <div className="flex h-20 w-20 flex-col items-center justify-end rounded-t-xl border-t-4 border-amber-700 bg-gradient-to-t from-amber-700/20 to-amber-700/5 pb-2 text-center sm:w-28">
                    <p className="w-full truncate px-2 text-sm font-bold">{topThree[2].displayName}</p>
                    <p className="mt-1 text-xs font-semibold text-amber-700">{topThree[2].totalXp} XP</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {myRank && myRank.rank > 3 && (
            <Card className="mb-6 flex items-center gap-4 border-accent bg-accent/5 p-4">
              <div className="w-8 text-center font-mono font-bold text-accent">{myRank.rank}</div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent font-bold text-white">
                {myRank.entry.displayName[0]}
              </div>
              <div className="flex-1 font-bold">{myRank.entry.displayName} (You)</div>
              <Badge variant="accent">{myRank.entry.totalXp} XP</Badge>
            </Card>
          )}

          <Card className="overflow-hidden">
            <div className="divide-y divide-bg-tertiary">
              {rest.map((entry, idx) => {
                const rank = idx + 4;
                const isMe = !isLocalMode && entry.userId === user?.id;

                return (
                  <div
                    key={rank}
                    className={cn(
                      'flex items-center gap-4 p-4 transition-colors hover:bg-bg-tertiary/30',
                      isMe && 'bg-accent/[0.03]'
                    )}
                  >
                    <div className="w-8 text-center font-mono font-medium text-text-muted">{rank}</div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-bg-tertiary font-bold text-text-secondary">
                      {entry.displayName[0]}
                    </div>
                    <div className="flex flex-1 items-center gap-2 font-medium">
                      <span className="truncate">{entry.displayName}</span>
                      {isMe && <Badge variant="accent" className="h-5 px-1.5 text-[10px]">YOU</Badge>}
                    </div>
                    <div className="mr-2 font-semibold text-text-primary">
                      {entry.totalXp} <span className="text-xs font-normal text-text-muted">XP</span>
                    </div>
                  </div>
                );
              })}
              {rest.length === 0 && (
                <div className="p-8 text-center text-text-muted">No more entries to display</div>
              )}
            </div>
          </Card>
        </>
      )}

      {!isLoading && !error && canShowLeaderboard && entries.length === 0 && (
        <Card className="p-8 text-center text-text-muted">
          No leaderboard entries are available right now.
        </Card>
      )}
    </div>
  );
}
