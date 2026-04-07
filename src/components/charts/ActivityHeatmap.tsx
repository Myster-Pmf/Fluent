import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { format, subDays, startOfWeek, isSameDay } from 'date-fns';

interface HeatmapData {
  date: string;
  level: 0 | 1 | 2 | 3;
  modules: number;
  xp: number;
}

interface ActivityHeatmapProps {
  data: HeatmapData[];
  days?: number;
}

const LEVEL_COLORS = [
  'var(--bg-tertiary)',
  'var(--accent-light)',
  'var(--accent-dark)',
  'var(--accent)',
];

// Lightweight tooltip — no framer motion, just CSS
function HeatmapTooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  return (
    <div
      className="relative"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 pointer-events-none">
          <div className="bg-text-primary text-bg-primary text-[10px] font-medium rounded px-2 py-1 whitespace-nowrap shadow-lg">
            {label}
          </div>
        </div>
      )}
    </div>
  );
}

export function ActivityHeatmap({ data, days = 180 }: ActivityHeatmapProps) {
  const today = new Date();

  const weeks = useMemo(() => {
    const startDate = startOfWeek(subDays(today, days - 1), { weekStartsOn: 0 });
    const dataMap = new Map(data.map(d => [d.date, d]));
    const calendar: Array<{ date: Date; value: HeatmapData | null }> = [];
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      const isoDate = format(date, 'yyyy-MM-dd');
      calendar.push({ date, value: dataMap.get(isoDate) ?? null });
    }
    const result: Array<typeof calendar> = [];
    for (let i = 0; i < calendar.length; i += 7) result.push(calendar.slice(i, i + 7));
    return result;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, days]);

  return (
    <div className="w-full">
      {/* Scrollable container — scrolls horizontally on mobile */}
      <div className="overflow-x-auto pb-1 no-scrollbar">
        <div className="flex gap-[3px] items-start" style={{ minWidth: `${weeks.length * 15}px` }}>
          {/* Day labels */}
          <div className="flex flex-col gap-[3px] mt-5 mr-1 shrink-0">
            {['', 'M', '', 'W', '', 'F', ''].map((d, i) => (
              <div key={i} className="h-[11px] text-[9px] text-text-muted font-medium leading-[11px]">{d}</div>
            ))}
          </div>

          {/* Weeks */}
          {weeks.map((week, wIndex) => {
            const firstDayOfMonth = week.find(d => d.date.getDate() === 1);
            const showMonth = firstDayOfMonth || (wIndex === 0);
            const monthName = showMonth ? format(firstDayOfMonth?.date ?? week[0].date, 'MMM') : '';

            return (
              <div key={wIndex} className="flex flex-col gap-[3px] shrink-0">
                <div className="h-5 text-[9px] text-text-muted font-medium leading-5">{monthName}</div>
                {week.map((day, dIndex) => {
                  const isDateToday = isSameDay(day.date, today);
                  const label = day.value
                    ? `${format(day.date, 'MMM d')} · ${day.value.modules} modules · ${day.value.xp} XP`
                    : format(day.date, 'MMM d');

                  return (
                    <HeatmapTooltip key={dIndex} label={label}>
                      <div
                        className={cn(
                          'w-[11px] h-[11px] rounded-[2px]',
                          isDateToday && 'ring-1 ring-accent ring-offset-[1px] ring-offset-bg-primary'
                        )}
                        style={{ backgroundColor: LEVEL_COLORS[day.value?.level ?? 0] }}
                      />
                    </HeatmapTooltip>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-1.5 mt-3 text-[10px] text-text-muted">
        <span>Less</span>
        {[0, 1, 2, 3].map(l => (
          <div key={l} className="w-[10px] h-[10px] rounded-[2px]" style={{ backgroundColor: LEVEL_COLORS[l] }} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
