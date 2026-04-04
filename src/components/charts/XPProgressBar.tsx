import { motion } from 'framer-motion';

interface XPProgressBarProps {
  currentXP: number;
  requiredXP: number;
  level: number;
  className?: string;
  animate?: boolean;
}

export function XPProgressBar({ currentXP, requiredXP, level, className, animate = true }: XPProgressBarProps) {
  const percent = requiredXP > 0 ? Math.min(100, Math.max(0, (currentXP / requiredXP) * 100)) : 100;

  return (
    <div className={className}>
      <div className="flex justify-between items-end mb-2">
        <span className="font-display font-semibold text-lg text-text-primary">
          Level {level}
        </span>
        <span className="text-sm font-medium text-text-muted">
          {currentXP} / {requiredXP} XP
        </span>
      </div>
      
      <div className="h-4 w-full bg-bg-tertiary rounded-full overflow-hidden relative shadow-inner">
        {animate ? (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${percent}%` }}
            transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}
            className="h-full bg-accent relative"
          >
            {/* Shimmer effect inside the bar line */}
            <div className="absolute top-0 right-0 bottom-0 left-0 bg-gradient-to-r from-transparent via-white/20 to-transparent w-[200%] animate-[shimmer_2s_infinite]" />
          </motion.div>
        ) : (
          <div className="h-full bg-accent" style={{ width: `${percent}%` }} />
        )}
      </div>
    </div>
  );
}
