import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/utils';
import { format, subDays, startOfWeek, isSameDay } from 'date-fns';

interface HeatmapData {
  date: string; // ISO yyyy-MM-dd
  level: 0 | 1 | 2 | 3; // 0=none, 1=partial, 2=good, 3=great
  modules: number;
  xp: number;
}

interface ActivityHeatmapProps {
  data: HeatmapData[];
  days?: number; // Usually 364 (52 weeks)
}

export function ActivityHeatmap({ data, days = 364 }: ActivityHeatmapProps) {
  // Generate the last `days` days
  const today = new Date();
  const startDate = startOfWeek(subDays(today, days - 1), { weekStartsOn: 0 }); // Sunday start
  
  const calendar: Array<{ date: Date; value: HeatmapData | null }> = [];
  
  // Fill the calendar array
  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    
    const isoDate = format(date, 'yyyy-MM-dd');
    const value = data.find(d => d.date === isoDate) || null;
    
    calendar.push({ date, value });
  }

  // Group by weeks (7 days per column)
  const weeks: Array<typeof calendar> = [];
  for (let i = 0; i < calendar.length; i += 7) {
    weeks.push(calendar.slice(i, i + 7));
  }

  const getLevelColor = (level?: 0 | 1 | 2 | 3) => {
    switch (level) {
      case 1: return 'var(--accent-light)'; // 1 module
      case 2: return 'var(--accent-dark)';  // 2-3 modules
      case 3: return 'var(--accent)';       // 4 modules
      default: return 'var(--bg-tertiary)'; // 0 modules
    }
  };

  return (
    <div className="w-full overflow-x-auto pb-4 no-scrollbar">
      <div className="min-w-fit flex gap-1 items-start">
        {/* Day labels */}
        <div className="flex flex-col gap-1 mt-6 mr-1 text-[10px] text-text-muted font-medium h-fit">
          <span className="h-[12px] leading-[12px]" />
          <span className="h-[12px] leading-[12px]">Mon</span>
          <span className="h-[12px] leading-[12px]" />
          <span className="h-[12px] leading-[12px]">Wed</span>
          <span className="h-[12px] leading-[12px]" />
          <span className="h-[12px] leading-[12px]">Fri</span>
          <span className="h-[12px] leading-[12px]" />
        </div>

        {/* Grid */}
        <div className="flex gap-1">
          {weeks.map((week, wIndex) => {
            // Month label conditionally
            const firstDayOfMonth = week.find(d => d.date.getDate() === 1);
            const showMonth = firstDayOfMonth || (wIndex === 0 && week[0].date.getDate() <= 7);
            const monthName = showMonth ? format(showMonth ? firstDayOfMonth!.date : week[0].date, 'MMM') : '';

            return (
              <div key={wIndex} className="flex flex-col gap-1">
                {/* Month header height slot */}
                <div className="h-5 text-[10px] text-text-muted font-medium">
                  {monthName}
                </div>
                
                {week.map((day, dIndex) => {
                  const isDateToday = isSameDay(day.date, today);
                  
                  const tooltipContent = (
                    <div className="text-center">
                      <p className="font-semibold">{format(day.date, 'MMM d, yyyy')}</p>
                      {day.value ? (
                        <p className="text-text-muted mt-1">{day.value.modules} modules • {day.value.xp} XP</p>
                      ) : (
                        <p className="text-text-muted mt-1">No practice</p>
                      )}
                    </div>
                  );

                  return (
                    <Tooltip key={dIndex} content={tooltipContent} delayMs={100}>
                      <div
                        className={cn(
                          'w-[12px] h-[12px] rounded-[3px] heatmap-cell',
                          isDateToday && 'ring-2 ring-accent ring-offset-1 ring-offset-bg-primary z-10 relative'
                        )}
                        style={{ backgroundColor: getLevelColor(day.value?.level) }}
                      />
                    </Tooltip>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Legend */}
      <div className="flex items-center justify-end gap-2 mt-4 text-xs text-text-muted">
        <span>Less</span>
        <div className="flex gap-1">
          {[0, 1, 2, 3].map(level => (
            <div 
              key={level} 
              className="w-3 h-3 rounded-[2px]" 
              style={{ backgroundColor: getLevelColor(level as 0|1|2|3) }} 
            />
          ))}
        </div>
        <span>More</span>
      </div>
    </div>
  );
}
