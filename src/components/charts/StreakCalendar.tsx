import { useMemo } from 'react';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isToday, isSameDay } from 'date-fns';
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

  // O(1) lookup instead of O(n) .some() per day
  const activeDaySet = useMemo(() => {
    return new Set(activeDays.map(d => format(new Date(d), 'yyyy-MM-dd')));
  }, [activeDays]);

  return (
    <div className="w-full rounded-2xl bg-bg-secondary p-3 sm:p-5 border border-bg-tertiary">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display font-semibold text-sm sm:text-base">{format(monthDate, 'MMMM yyyy')}</h3>
        <div className="flex items-center gap-1 text-accent">
          <Flame size={15} />
          <span className="text-xs font-medium">Streak</span>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
          <div key={i} className="flex items-center justify-center text-[10px] font-semibold text-text-muted h-6">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid — outer cell fills column, inner circle is fixed size */}
      <div className="grid grid-cols-7">
        {leadingBlanks.map((_, i) => (
          <div key={`blank-${i}`} className="h-8 sm:h-9" />
        ))}

        {days.map((date, i) => {
          const dateStr = format(date, 'yyyy-MM-dd');
          const active = activeDaySet.has(dateStr);
          const today = isToday(date);
          const missed = !active && date < now && !today;

          return (
            <div key={i} className="flex items-center justify-center h-8 sm:h-9">
              <div
                title={`${format(date, 'MMM d')}${active ? ' · Practiced 🔥' : missed ? ' · Missed' : ''}`}
                className={cn(
                  // Use CSS clamp for responsive circle — smaller on mobile, bigger on desktop
                  'h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center',
                  'text-[11px] sm:text-xs font-semibold transition-all duration-150 shrink-0 select-none',
                  active && 'bg-accent text-white shadow-sm shadow-accent/20',
                  missed && 'bg-danger/10 text-danger/40',
                  !active && !missed && !today && 'text-text-secondary',
                  today && !active && 'ring-2 ring-accent ring-offset-1 ring-offset-bg-secondary text-accent',
                  today && active && 'bg-accent text-white ring-2 ring-accent ring-offset-1 ring-offset-bg-secondary',
                )}
              >
                {format(date, 'd')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
