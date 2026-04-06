import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileNav } from './MobileNav';
import { useAppStore } from '@/store/useAppStore';

export function AppShell() {
  const { isOnboarded } = useAppStore();
  const location = useLocation();

  // Redirect to onboarding if not onboarded
  if (!isOnboarded && location.pathname !== '/onboard') {
    return <Navigate to="/onboard" replace />;
  }

  // Full screen pages (no shell)
  if (['/onboard'].includes(location.pathname)) {
    return <Outlet />;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-bg-primary transition-colors duration-300">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden relative">
        <TopBar />
        <main className="flex-1 overflow-y-auto pb-[72px] lg:pb-0 custom-scrollbar scroll-smooth">
          <Outlet />
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
