import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Users, Activity, HardDrive, Shield } from 'lucide-react';
import { dataService } from '@/lib/dataService';
import { useAppStore } from '@/store/useAppStore';
import { AppShell } from '@/components/layout/AppShell';

export function AdminDashboard() {
  const { user, mode } = useAppStore();
  const [stats, setStats] = useState({
    users: 0,
    sessions: 0,
    activeToday: 0,
    storageMB: 0,
  });

  useEffect(() => {
    // In a real app, this hits the admin metrics endpoint
    // We mock it for now to prove structure
    if (mode === 'cloud' && user?.role === 'admin') {
      setTimeout(() => {
        setStats({
          users: 142,
          sessions: 4521,
          activeToday: 38,
          storageMB: 2045,
        });
      }, 500);
    }
  }, [mode, user]);

  if (user?.role !== 'admin' && mode === 'cloud') {
    return <div className="p-10 text-center text-danger">Access Denied. Admin only.</div>;
  }

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10">
        <h1 className="font-display flex items-center text-3xl font-bold tracking-tight gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-danger/10 text-danger text-sm">
            <Shield size={22} />
          </div>
          Admin Dashboard
        </h1>
        <p className="mt-2 text-text-muted">Manage users, content, and system configuration.</p>
        {mode === 'local' && (
          <div className="mt-4 p-3 bg-warning-light/30 border border-warning-light rounded-lg text-warning-dark text-sm">
            <strong>Note:</strong> Admin tools are mostly non-functional in Local mode, as content is stored in your personal IndexedDB instead of a central Turso database.
          </div>
        )}
      </header>

      <div className="grid gap-6 md:grid-cols-4 mb-8">
        <Card className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-semibold text-text-muted uppercase">Users</p>
              <h3 className="text-3xl font-bold font-display mt-1">{stats.users}</h3>
            </div>
            <Users className="text-accent" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-semibold text-text-muted uppercase">Sessions</p>
              <h3 className="text-3xl font-bold font-display mt-1">{stats.sessions}</h3>
            </div>
            <Activity className="text-success" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-semibold text-text-muted uppercase">Active Today</p>
              <h3 className="text-3xl font-bold font-display mt-1">{stats.activeToday}</h3>
            </div>
            <Activity className="text-warning" />
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-sm font-semibold text-text-muted uppercase">Storage</p>
              <h3 className="text-3xl font-bold font-display mt-1">{stats.storageMB} <span className="text-lg">MB</span></h3>
            </div>
            <HardDrive className="text-blue-500" />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6 cursor-pointer hover:border-accent transition-colors">
          <h2 className="text-xl font-bold font-display mb-2">Content Manager</h2>
          <p className="text-text-muted text-sm mb-4">Add, edit or remove passages, phrases and roleplay scenarios.</p>
          <Button variant="secondary">Manage Content</Button>
        </Card>
        <Card className="p-6 cursor-pointer hover:border-accent transition-colors">
          <h2 className="text-xl font-bold font-display mb-2">Podcast Manager</h2>
          <p className="text-text-muted text-sm mb-4">Upload long audio files, chunk them, and distribute to users.</p>
          <Button variant="secondary">Manage Podcasts</Button>
        </Card>
      </div>
    </div>
  );
}
