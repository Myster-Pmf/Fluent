import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Target, Settings, BarChart2, Grid3X3, BookOpen, MessageCircle, Mic2, Zap, Headphones, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const PRIMARY_NAV = [
  { name: 'Home', icon: Home, path: '/' },
  { name: 'Session', icon: Target, path: '/session' },
  { name: 'Progress', icon: BarChart2, path: '/progress' },
  { name: 'Settings', icon: Settings, path: '/settings' },
];

const MODULE_NAV = [
  { name: 'Podcast', icon: Headphones, path: '/podcast' },
  { name: 'Passage', icon: BookOpen, path: '/passage' },
  { name: 'Phrases', icon: MessageCircle, path: '/phrases' },
  { name: 'Roleplay', icon: Zap, path: '/roleplay' },
];

export function MobileNav() {
  const [showModules, setShowModules] = useState(false);

  return (
    <>
      {/* Module drawer */}
      {showModules && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setShowModules(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div
            className="absolute bottom-20 left-0 right-0 bg-bg-primary border-t border-bg-tertiary rounded-t-2xl p-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-widest text-text-muted">Practice Modules</span>
              <button onClick={() => setShowModules(false)} className="text-text-muted hover:text-text-primary">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {MODULE_NAV.map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setShowModules(false)}
                  className={({ isActive }) => cn(
                    'flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl transition-all',
                    isActive ? 'bg-accent/10 text-accent' : 'bg-bg-secondary text-text-secondary hover:bg-bg-tertiary'
                  )}
                >
                  <item.icon size={22} />
                  <span className="text-[10px] font-semibold">{item.name}</span>
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-30 flex h-[60px] items-center justify-around border-t border-bg-tertiary bg-bg-primary/95 px-1 backdrop-blur-lg lg:hidden">
        {PRIMARY_NAV.slice(0, 2).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) => cn(
              'flex flex-col items-center justify-center gap-0.5 w-14 h-12 rounded-xl transition-all',
              isActive ? 'text-accent' : 'text-text-muted'
            )}
          >
            {({ isActive }) => (
              <>
                <div className={cn('flex items-center justify-center rounded-lg p-1 transition-colors', isActive ? 'bg-accent/10' : '')}>
                  <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className="text-[9px] font-semibold">{item.name}</span>
              </>
            )}
          </NavLink>
        ))}

        {/* Modules toggle */}
        <button
          onClick={() => setShowModules(v => !v)}
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 w-14 h-12 rounded-xl transition-all',
            showModules ? 'text-accent' : 'text-text-muted'
          )}
        >
          <div className={cn('flex items-center justify-center rounded-lg p-1 transition-colors', showModules ? 'bg-accent/10' : '')}>
            <Grid3X3 size={20} strokeWidth={showModules ? 2.5 : 2} />
          </div>
          <span className="text-[9px] font-semibold">Modules</span>
        </button>

        {PRIMARY_NAV.slice(2).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => cn(
              'flex flex-col items-center justify-center gap-0.5 w-14 h-12 rounded-xl transition-all',
              isActive ? 'text-accent' : 'text-text-muted'
            )}
          >
            {({ isActive }) => (
              <>
                <div className={cn('flex items-center justify-center rounded-lg p-1 transition-colors', isActive ? 'bg-accent/10' : '')}>
                  <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className="text-[9px] font-semibold">{item.name}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
