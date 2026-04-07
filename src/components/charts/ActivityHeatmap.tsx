import { useEffect, useMemo, useRef, useState } from 'react';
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
const HEATMAP_MONTH_LABEL_HEIGHT = 20;
const MOBILE_BREAKPOINT = 768;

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
        <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2">
          <div className="whitespace-nowrap rounded bg-text-primary px-2 py-1 text-[10px] font-medium text-bg-primary shadow-lg">
            {label}
          </div>
        </div>
      )}
    </div>
  );
}

export function ActivityHeatmap({ data, days = 180 }: ActivityHeatmapProps) {
  const today = useMemo(() => new Date(), []);
  const scrollRef = useRef<HTMLDivElement | null>(null);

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

  const currentWeekIndex = useMemo(() => {
    const todayIndex = weeks.findIndex((week) => week.some((day) => isSameDay(day.date, today)));
    if (todayIndex >= 0) return todayIndex;

    for (let i = weeks.length - 1; i >= 0; i--) {
      if (weeks[i].some((day) => day.value !== null)) {
        return i;
      }
    }

    return Math.max(weeks.length - 1, 0);
  }, [today, weeks]);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || typeof window === 'undefined') return;

    const focusCurrentWeek = () => {
      if (window.innerWidth >= MOBILE_BREAKPOINT) {
        scroller.scrollLeft = 0;
        return;
      }

      const maxScrollLeft = Math.max(scroller.scrollWidth - scroller.clientWidth, 0);
      if (maxScrollLeft <= 0) {
        scroller.scrollLeft = 0;
        return;
      }

      const targetRatio = weeks.length > 1 ? currentWeekIndex / (weeks.length - 1) : 1;
      scroller.scrollLeft = Math.round(maxScrollLeft * targetRatio);
    };

    focusCurrentWeek();
    window.addEventListener('resize', focusCurrentWeek);
    return () => window.removeEventListener('resize', focusCurrentWeek);
  }, [currentWeekIndex, weeks.length]);

  const weeksMinWidth =
    weeks.length * HEATMAP_CELL_MIN_SIZE + Math.max(weeks.length - 1, 0) * HEATMAP_GAP;

  const fullChartMinWidth =
    HEATMAP_LABEL_COLUMN_WIDTH + HEATMAP_GAP + weeksMinWidth;

  return (
    <div className="w-full min-w-0">
      <div ref={scrollRef} className="overflow-x-auto pb-1">
        <div className="min-w-full" style={{ minWidth: `${fullChartMinWidth}px` }}>
          <div className="flex items-start gap-[3px]">
            <div
              className="mt-5 flex shrink-0 flex-col gap-[3px]"
              style={{ width: `${HEATMAP_LABEL_COLUMN_WIDTH}px` }}
            >
              {DAY_LABELS.map((dayLabel, index) => (
                <div
                  key={index}
                  className="flex aspect-square min-h-[11px] items-center text-[9px] font-medium leading-none text-text-muted"
                >
                  {dayLabel}
                </div>
              ))}
            </div>

            <div
              className="grid min-w-0 flex-1 gap-[3px]"
              style={{
                gridTemplateColumns: `repeat(${weeks.length}, minmax(${HEATMAP_CELL_MIN_SIZE}px, 1fr))`,
                minWidth: `${weeksMinWidth}px`,
              }}
            >
              {weeks.map((week, wIndex) => {
                const firstDayOfMonth = week.find((d) => d.date.getDate() === 1);
                const showMonth = firstDayOfMonth || wIndex === 0;
                const monthName = showMonth ? format(firstDayOfMonth?.date ?? week[0].date, 'MMM') : '';

                return (
                  <div key={wIndex} className="flex min-w-0 flex-col gap-[3px]">
                    <div
                      className="text-[9px] font-medium leading-5 text-text-muted"
                      style={{ height: `${HEATMAP_MONTH_LABEL_HEIGHT}px` }}
                    >
                      {monthName}
                    </div>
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
