import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'accent' | 'success' | 'warning' | 'danger' | 'muted';
}

export const Badge = forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = 'default', ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide transition-colors',
          {
            'bg-bg-tertiary text-text-primary': variant === 'default',
            'bg-accent-light text-accent-dark': variant === 'accent',
            'bg-success-light text-success': variant === 'success',
            'bg-warning-light text-warning': variant === 'warning',
            'bg-danger/20 text-danger': variant === 'danger',
            'bg-bg-secondary text-text-muted border border-bg-tertiary': variant === 'muted',
          },
          className
        )}
        {...props}
      />
    );
  }
);
Badge.displayName = 'Badge';
