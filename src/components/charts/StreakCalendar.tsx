import { useMemo } from 'react';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isToday } from 'date-fns';
import { cn } from '@/lib/utils';
import { Flame } from 'lucide-react';

interface StreakCalendarProps {
  activeDays: string[];
  monthDate?: Date;
}

export function StreakCalendar({ activeDays, monthDate = new Date() }: StreakCalendarProps) {
  const start = startOfMonth(monthDate);
  const end = endOfMonth(monthDate);
  const days = eachDayOfInterval({ start, end });
  const startDay = start.getDay();
  const leadingBlanks = Array(startDay).fill(null);
  const now = new Date();

  const activeDaySet = useMemo(() => {
    return new Set(activeDays.map((d) => format(new Date(d), 'yyyy-MM-dd')));
  }, [activeDays]);

  return (
    <div className="w-full min-w-0 rounded-2xl border border-bg-tertiary bg-bg-secondary p-3 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="min-w-0 font-display text-sm font-semibold sm:text-base">
          {format(monthDate, 'MMMM yyyy')}
        </h3>
        <div className="flex shrink-0 items-center gap-1 text-accent">
          <Flame size={15} />
          <span className="text-xs font-medium">Streak</span>
        </div>
      </div>

      <div className="w-full min-w-0">
        <div className="mb-1 grid grid-cols-7 gap-1">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
            <div
              key={i}
              className="flex aspect-square min-w-0 items-center justify-center text-[10px] font-semibold text-text-muted"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {leadingBlanks.map((_, i) => (
            <div key={`blank-${i}`} className="aspect-square min-w-0" />
          ))}

          {days.map((date, i) => {
            const dateStr = format(date, 'yyyy-MM-dd');
            const active = activeDaySet.has(dateStr);
            const today = isToday(date);
            const missed = !active && date < now && !today;

            return (
              <div key={i} className="flex aspect-square min-w-0 items-center justify-center">
                <div
                  title={`${format(date, 'MMM d')}${active ? ' · Practiced 🔥' : missed ? ' · Missed' : ''}`}
                  className={cn(
                    'flex h-full w-full max-h-9 max-w-9 items-center justify-center rounded-full select-none text-[11px] font-semibold transition-all duration-150',
                    active && 'bg-accent text-white shadow-sm shadow-accent/20',
                    missed && 'bg-danger/10 text-danger/40',
                    !active && !missed && !today && 'text-text-secondary',
                    today && !active && 'text-accent ring-2 ring-accent ring-offset-1 ring-offset-bg-secondary',
                    today && active && 'bg-accent text-white ring-2 ring-accent ring-offset-1 ring-offset-bg-secondary'
                  )}
                >
                  {format(date, 'd')}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
