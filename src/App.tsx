import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { ToastProvider } from '@/components/ui/Toast';
import { useProgressStore } from '@/store/useProgressStore';
import { useSessionStore } from '@/store/useSessionStore';
import { AppShell } from '@/components/layout/AppShell';

// Pages
import { Onboarding } from '@/pages/Onboarding';
import { Home } from '@/pages/Home';
import { Session } from '@/pages/Session';
import { PodcastModule } from '@/pages/PodcastModule';
import { PassageModule } from '@/pages/PassageModule';
import { PhrasesModule } from '@/pages/PhrasesModule';
import { RoleplayModule } from '@/pages/RoleplayModule';
import { Progress } from '@/pages/Progress';
import { Leaderboard } from '@/pages/Leaderboard';
import { Settings } from '@/pages/Settings';
import { AdminDashboard } from '@/pages/admin/AdminDashboard';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Home /> },
      { path: 'onboard', element: <Onboarding /> },
      { path: 'session', element: <Session /> },
      { path: 'podcast', element: <PodcastModule /> },
      { path: 'passages', element: <PassageModule /> },
      { path: 'phrases', element: <PhrasesModule /> },
      { path: 'roleplay', element: <RoleplayModule /> },
      { path: 'progress', element: <Progress /> },
      { path: 'leaderboard', element: <Leaderboard /> },
      { path: 'settings', element: <Settings /> },
      { path: 'admin', element: <AdminDashboard /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

export default function App() {
  const { loadProgress } = useProgressStore();
  const { initSession } = useSessionStore();

  useEffect(() => {
    // Initialize required stores
    loadProgress();
    initSession();
  }, [loadProgress, initSession]);

  return (
    <>
      <RouterProvider router={router} />
      <ToastProvider />
    </>
  );
}
