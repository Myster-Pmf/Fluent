import { Mic, Square } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

interface RecordButtonProps {
  isRecording: boolean;
  onClick: () => void;
  disabled?: boolean;
  size?: 'md' | 'lg' | 'xl';
  className?: string;
}

export function RecordButton({ isRecording, onClick, disabled, size = 'lg', className }: RecordButtonProps) {
  const pixelSize = size === 'md' ? 64 : size === 'lg' ? 80 : 96;
  const iconSize = size === 'md' ? 24 : size === 'lg' ? 32 : 40;

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <motion.button
        type="button"
        disabled={disabled}
        onClick={onClick}
        whileTap={{ scale: 0.9 }}
        className={cn(
          'relative z-10 flex cursor-pointer items-center justify-center rounded-full transition-colors duration-300',
          {
            'bg-bg-tertiary text-text-muted hover:bg-bg-secondary hover:text-text-primary': !isRecording,
            'bg-danger text-white': isRecording,
            'opacity-50 cursor-not-allowed': disabled,
          }
        )}
        style={{ width: pixelSize, height: pixelSize }}
        aria-label={isRecording ? 'Stop recording' : 'Start recording'}
      >
        {isRecording ? <Square size={iconSize} fill="currentColor" /> : <Mic size={iconSize} />}
      </motion.button>
      
      {/* Pulse effect when recording */}
      {isRecording && (
        <>
          <div className="absolute inset-0 z-0 animate-pulse-ring rounded-full border-2 border-danger opacity-0" />
          <div className="absolute inset-0 z-0 animate-pulse-ring rounded-full border-2 border-danger opacity-0" style={{ animationDelay: '0.75s' }} />
        </>
      )}
    </div>
  );
}
