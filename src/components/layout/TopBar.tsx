import { Bell } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

export function TopBar() {
  const { user } = useAppStore();

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-bg-tertiary bg-bg-primary/80 px-4 backdrop-blur-md lg:hidden">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-white">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" x2="12" y1="19" y2="22" />
          </svg>
        </div>
        <span className="font-display text-xl font-bold tracking-tight text-text-primary">
          Fluent
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button className="relative flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-bg-secondary">
          <Bell size={20} />
          <span className="absolute right-[8px] top-[8px] h-2 w-2 rounded-full bg-danger border border-bg-primary" />
        </button>
        
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-light text-sm font-bold text-accent">
          {user?.displayName?.[0]?.toUpperCase() || 'U'}
        </div>
      </div>
    </header>
  );
}
