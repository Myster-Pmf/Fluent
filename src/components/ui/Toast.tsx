import { Toaster, toast } from 'sonner';
import { useTheme } from '@/hooks/useTheme';

export function ToastProvider() {
  const { theme } = useTheme();

  return (
    <Toaster
      theme={theme === 'system' ? 'system' : theme}
      position="bottom-center"
      toastOptions={{
        className: 'font-body rounded-xl shadow-lg border border-bg-tertiary',
        style: {
          background: 'var(--bg-secondary)',
          color: 'var(--text-primary)',
        },
        success: {
          iconTheme: {
            primary: 'var(--success)',
            secondary: 'white',
          },
        },
        error: {
          iconTheme: {
            primary: 'var(--danger)',
            secondary: 'white',
          },
        },
      }}
    />
  );
}

export { toast };
