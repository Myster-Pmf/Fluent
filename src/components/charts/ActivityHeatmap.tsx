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
] as const;

const DAY_LABELS = ['', 'M', '', 'W', '', 'F', ''] as const;
const HEATMAP_LABEL_COLUMN_WIDTH = 16;
const HEATMAP_CELL_MIN_SIZE = 11;
const HEATMAP_GAP = 3;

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
        <div className="absolute bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2 pointer-events-none">
          <div className="whitespace-nowrap rounded bg-text-primary px-2 py-1 text-[10px] font-medium text-bg-primary shadow-lg">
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
    const dataMap = new Map(data.map((d) => [d.date, d]));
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

  const minGridWidth =
    HEATMAP_LABEL_COLUMN_WIDTH +
    weeks.length * HEATMAP_CELL_MIN_SIZE +
    (weeks.length + 1) * HEATMAP_GAP;

  return (
    <div className="w-full min-w-0">
      <div className="overflow-x-auto pb-1">
        <div
          className="flex min-w-full w-max items-start gap-[3px]"
          style={{ minWidth: `${minGridWidth}px` }}
        >
          <div className="mt-5 mr-1 flex w-4 shrink-0 flex-col gap-[3px]" style={{ width: `${HEATMAP_LABEL_COLUMN_WIDTH}px` }}>
            {DAY_LABELS.map((dayLabel, index) => (
              <div
                key={index}
                className="flex aspect-square min-h-[11px] items-center text-[9px] font-medium leading-none text-text-muted"
              >
                {dayLabel}
              </div>
            ))}
          </div>

          {weeks.map((week, wIndex) => {
            const firstDayOfMonth = week.find((d) => d.date.getDate() === 1);
            const showMonth = firstDayOfMonth || wIndex === 0;
            const monthName = showMonth ? format(firstDayOfMonth?.date ?? week[0].date, 'MMM') : '';

            return (
              <div key={wIndex} className="flex min-w-[11px] flex-1 flex-col gap-[3px]">
                <div className="h-5 text-[9px] font-medium leading-5 text-text-muted">{monthName}</div>
                {week.map((day, dIndex) => {
                  const isDateToday = isSameDay(day.date, today);
                  const label = day.value
                    ? `${format(day.date, 'MMM d')} · ${day.value.modules} modules · ${day.value.xp} XP`
                    : format(day.date, 'MMM d');

                  return (
                    <HeatmapTooltip key={dIndex} label={label}>
                      <div
                        className={cn(
                          'aspect-square w-full rounded-[2px]',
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

      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-text-muted">
        <span>Less</span>
        {[0, 1, 2, 3].map((level) => (
          <div
            key={level}
            className="h-[10px] w-[10px] rounded-[2px]"
            style={{ backgroundColor: LEVEL_COLORS[level] }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
