import { NavLink, Link } from 'react-router-dom';
import { 
  Home, 
  Target, 
  Headphones, 
  BookOpen, 
  MessageCircle, 
  Zap, 
  BarChart2, 
  Trophy, 
  Settings,
  Moon,
  Sun,
  Shield
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';

export function Sidebar() {
  const { theme, toggleTheme } = useTheme();
  const { mode, user } = useAppStore();

  const NAV_ITEMS = [
    { section: 'Daily', items: [
      { name: 'Home', icon: Home, path: '/' },
      { name: "Today's Session", icon: Target, path: '/session' },
    ]},
    { section: 'Modules', items: [
      { name: 'Podcast', icon: Headphones, path: '/podcast' },
      { name: 'Passages', icon: BookOpen, path: '/passages' },
      { name: 'Phrases', icon: MessageCircle, path: '/phrases' },
      { name: 'Roleplay', icon: Zap, path: '/roleplay' },
    ]},
    { section: 'Overview', items: [
      { name: 'Progress', icon: BarChart2, path: '/progress' },
      { name: 'Leaderboard', icon: Trophy, path: '/leaderboard' },
      { name: 'Settings', icon: Settings, path: '/settings' },
    ]},
  ];

  return (
    <aside className="hidden h-screen w-64 flex-col border-r border-bg-tertiary bg-bg-secondary lg:flex">
      {/* Brand */}
      <div className="flex h-20 items-center justify-between px-6 pt-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white shadow-sm">
            <MicIcon size={18} />
          </div>
          <span className="font-display text-2xl font-bold tracking-tight text-text-primary">
            Fluent
          </span>
        </div>
      </div>

      {/* User Profile */}
      <div className="px-6 py-4">
        <div className="flex items-center gap-3 rounded-xl border border-bg-tertiary bg-bg-primary p-3 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-light text-accent font-bold">
            {user?.displayName?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="truncate text-sm font-semibold text-text-primary">
              {user?.displayName || 'Guest User'}
            </span>
            <span className="text-xs text-text-muted">
              Focus level <span className="font-medium text-accent">Lvl 1</span>
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-4 py-2 custom-scrollbar">
        {NAV_ITEMS.map((group, idx) => (
          <div key={idx} className="mb-6">
            <h4 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
              {group.section}
            </h4>
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive 
                      ? 'bg-accent-light text-accent-dark shadow-sm border border-accent/10' 
                      : 'text-text-secondary hover:bg-bg-tertiary/50 hover:text-text-primary'
                  )}
                >
                  <item.icon size={18} />
                  {item.name}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer / Controls */}
      <div className="flex items-center justify-between border-t border-bg-tertiary px-6 py-4 mt-auto">
        <button 
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-bg-tertiary/50 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary transition-colors cursor-pointer"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        
        {(mode === 'local' || user?.role === 'admin') && (
          <Link 
            to="/admin"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-danger/10 text-danger hover:bg-danger/20 transition-colors"
            title="Admin Panel"
            aria-label="Admin Panel"
          >
            <Shield size={16} />
          </Link>
        )}
        
        <Badge variant={mode === 'local' ? 'muted' : 'accent'}>
          {mode === 'local' ? 'Local Mode' : 'Cloud Mode'}
        </Badge>
      </div>
    </aside>
  );
}

function MicIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
    </svg>
  );
}
