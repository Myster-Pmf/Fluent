import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-150 active:scale-95 disabled:pointer-events-none disabled:opacity-50',
          {
            // Variants
            'bg-accent text-white hover:bg-accent-dark shadow-sm hover:shadow-md': variant === 'primary',
            'bg-bg-secondary text-text-primary border border-bg-tertiary hover:border-accent': variant === 'secondary',
            'text-accent hover:bg-accent-light': variant === 'ghost',
            'bg-danger text-white hover:bg-danger/90': variant === 'destructive',
            'border-2 border-accent text-accent hover:bg-accent-light': variant === 'outline',
            
            // Sizes
            'h-9 px-4 rounded-lg text-sm': size === 'sm',
            'h-12 px-6 rounded-xl': size === 'md',
            'h-14 px-8 rounded-xl text-lg': size === 'lg',
            'h-10 w-10 rounded-full': size === 'icon',
          },
          className
        )}
        {...props}
      >
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
