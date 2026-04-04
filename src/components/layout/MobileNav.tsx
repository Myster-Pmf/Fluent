import { NavLink } from 'react-router-dom';
import { Home, Target, Settings, BarChart2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function MobileNav() {
  const NAV_ITEMS = [
    { name: 'Home', icon: Home, path: '/' },
    { name: 'Session', icon: Target, path: '/session' },
    { name: 'Progress', icon: BarChart2, path: '/progress' },
    { name: 'Settings', icon: Settings, path: '/settings' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 flex h-20 items-center justify-around border-t border-bg-tertiary bg-bg-primary/90 px-2 pb-safe-bottom backdrop-blur-lg lg:hidden">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) => cn(
            'flex flex-col items-center justify-center gap-1 w-16 h-14 rounded-xl transition-all duration-200',
            isActive 
              ? 'text-accent' 
              : 'text-text-muted hover:text-text-primary'
          )}
        >
          {({ isActive }) => (
            <>
              <div className={cn(
                'flex items-center justify-center rounded-full p-1.5 transition-colors',
                isActive ? 'bg-accent-light' : 'bg-transparent'
              )}>
                <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className={cn(
                'text-[10px] font-semibold',
                isActive ? 'text-accent' : 'font-medium'
              )}>
                {item.name}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
