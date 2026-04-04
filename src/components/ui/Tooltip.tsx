import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export function Tooltip({ content, children, delayMs = 300, className, position = 'top' }: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);

  const show = () => {
    if (timeoutId) clearTimeout(timeoutId);
    setTimeoutId(setTimeout(() => setIsVisible(true), delayMs));
  };

  const hide = () => {
    if (timeoutId) clearTimeout(timeoutId);
    setIsVisible(false);
  };

  return (
    <div
      className="relative inline-block w-fit"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'absolute z-50 whitespace-nowrap rounded-lg bg-text-primary px-3 py-1.5 text-xs font-medium text-bg-primary shadow-sm',
              {
                'bottom-full left-1/2 -translate-x-1/2 mb-2': position === 'top',
                'top-full left-1/2 -translate-x-1/2 mt-2': position === 'bottom',
                'right-full top-1/2 -translate-y-1/2 mr-2': position === 'left',
                'left-full top-1/2 -translate-y-1/2 ml-2': position === 'right',
              },
              className
            )}
          >
            {content}
            {/* Arrow */}
            <div
              className={cn('absolute h-2 w-2 bg-text-primary rotate-45', {
                'bottom-[-4px] left-1/2 -translate-x-1/2': position === 'top',
                'top-[-4px] left-1/2 -translate-x-1/2': position === 'bottom',
                'right-[-4px] top-1/2 -translate-y-1/2': position === 'left',
                'left-[-4px] top-1/2 -translate-y-1/2': position === 'right',
              })}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
