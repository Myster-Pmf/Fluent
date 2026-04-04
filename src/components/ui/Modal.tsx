import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  preventOutsideClick?: boolean;
}

export function Modal({ isOpen, onClose, title, children, className, preventOutsideClick }: ModalProps) {
  // Prevent body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !preventOutsideClick) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose, preventOutsideClick]);

  if (!isOpen) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !preventOutsideClick && onClose()}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
            className={cn(
              "relative z-10 w-full max-w-md overflow-hidden rounded-3xl bg-bg-primary shadow-xl",
              className
            )}
            onClick={e => e.stopPropagation()}
          >
            {title && (
              <div className="flex items-center justify-between border-b border-bg-tertiary/50 px-6 py-4">
                <h2 className="font-display text-xl font-semibold">{title}</h2>
                <button
                  onClick={onClose}
                  className="rounded-full p-2 text-text-muted hover:bg-bg-secondary hover:text-text-primary transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            )}
            {!title && (
              <button
                onClick={onClose}
                className="absolute right-4 top-4 z-20 rounded-full p-2 text-text-muted hover:bg-bg-secondary hover:text-text-primary transition-colors"
              >
                <X size={20} />
              </button>
            )}
            <div className="px-6 py-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
