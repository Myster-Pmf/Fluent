import { startOfMonth, endOfMonth, eachDayOfInterval, format, isSameMonth, isToday, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { Flame } from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';

interface StreakCalendarProps {
  activeDays: string[]; // Array of ISO dates
  monthDate?: Date; // Defaults to current month
}

export function StreakCalendar({ activeDays, monthDate = new Date() }: StreakCalendarProps) {
  const start = startOfMonth(monthDate);
  const end = endOfMonth(monthDate);
  const days = eachDayOfInterval({ start, end });

  // Get leading empty days for grid alignment (assuming week starts on Sunday)
  const startDay = start.getDay();
  const leadingBlanks = Array(startDay).fill(null);

  const isDayActive = (date: Date) => {
    return activeDays.some(d => isSameDay(new Date(d), date));
  };

  const isDayMissed = (date: Date) => {
    return !isDayActive(date) && date < new Date() && !isToday(date);
  };

  return (
    <div className="w-full rounded-2xl bg-bg-secondary p-5 border border-bg-tertiary">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-lg">{format(monthDate, 'MMMM yyyy')}</h3>
        <div className="flex items-center gap-1.5 text-accent font-medium">
          <Flame size={18} className="streak-fire" />
          <span className="text-sm">Month Streak</span>
        </div>
      </div>

      {/* Days of week header */}
      <div className="grid grid-cols-7 mb-2">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
          <div key={i} className="flex items-center justify-center text-[11px] font-semibold text-text-muted h-7">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid — each cell is exactly 36x36 to ensure perfect circles */}
      <div className="grid grid-cols-7 gap-y-1.5">
        {leadingBlanks.map((_, i) => (
          <div key={`blank-${i}`} className="h-9 w-full" />
        ))}

        {days.map((date, i) => {
          const active = isDayActive(date);
          const missed = isDayMissed(date);
          const today = isToday(date);

          return (
            <Tooltip
              key={i}
              content={
                <div className="text-center">
                  <p className="font-medium mb-1">{format(date, 'MMM d, yyyy')}</p>
                  <p className="text-xs text-text-muted">
                    {active ? 'Practice completed! 🔥' : missed ? 'Missed day' : 'Upcoming'}
                  </p>
                </div>
              }
            >
              {/* Use flex centering with explicit size for perfect circle */}
              <div className="flex items-center justify-center h-9 w-full">
                <div
                  className={cn(
                    'h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all duration-200 shrink-0',
                    active && 'bg-accent text-white shadow-sm',
                    missed && !today && 'bg-danger/10 text-danger/50',
                    !active && !missed && !today && 'text-text-secondary hover:bg-bg-tertiary',
                    today && !active && 'ring-2 ring-accent ring-offset-1 ring-offset-bg-secondary text-accent font-bold',
                    today && active && 'bg-accent text-white ring-2 ring-accent ring-offset-1 ring-offset-bg-secondary',
                  )}
                >
                  {format(date, 'd')}
                </div>
              </div>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
