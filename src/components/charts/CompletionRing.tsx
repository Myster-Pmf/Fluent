import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

interface CompletionRingProps {
  percent: number; // 0 to 100
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function CompletionRing({ percent, size = 120, strokeWidth = 10, className }: CompletionRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const safePercent = Math.min(100, Math.max(0, percent));
  const offset = circumference - (safePercent / 100) * circumference;

  const isComplete = safePercent === 100;

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      {/* Background ring */}
      <svg className="absolute -rotate-90 transform" width={size} height={size}>
        <circle
          stroke="var(--bg-tertiary)"
          fill="transparent"
          strokeWidth={strokeWidth}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        {/* Colored progress ring */}
        <motion.circle
          stroke={isComplete ? 'var(--success)' : 'var(--accent)'}
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{ strokeDasharray: circumference }}
        />
      </svg>
      
      {/* Inner content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {isComplete ? (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: 'spring' }}
            className="rounded-full bg-success-light p-2 text-success"
          >
            <Check size={size / 3} strokeWidth={3} />
          </motion.div>
        ) : (
          <>
            <span className="font-display text-3xl font-bold">{safePercent}%</span>
            <span className="text-xs text-text-muted">Done</span>
          </>
        )}
      </div>
    </div>
  );
}
