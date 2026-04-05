import { Outlet, Navigate, NavLink } from 'react-router-dom';
import { Shield, Home, Users, Database, LogOut, Settings, BarChart2, HardDrive, Headphones } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

export function AdminLayout() {
  const { user, mode } = useAppStore();

  // Allow admin access in local mode (dev) OR if user has admin role in cloud mode
  // Also allow if VITE_ADMIN_BYPASS is set (for dev/testing)
  const adminBypass = import.meta.env.VITE_ADMIN_BYPASS === 'true';
  const hasAccess = adminBypass || mode === 'local' || user?.role === 'admin';
  
  if (!hasAccess) {
    return <Navigate to="/" />;
  }

  return (
    <div className="flex h-screen w-full bg-bg-primary text-text-primary overflow-hidden">
      {/* Admin Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r border-bg-tertiary bg-bg-secondary flex flex-col hidden md:flex">
        <div className="p-6 flex items-center gap-3 border-b border-bg-tertiary">
          <div className="bg-danger text-white p-2 rounded-xl">
             <Shield size={20} />
          </div>
          <span className="font-display font-bold text-xl tracking-tight leading-none pt-1">Admin Shell</span>
        </div>
        
        <nav className="flex-1 p-4 flex flex-col gap-1">
          <NavLink 
            to="/admin" 
            end 
            className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-bg-tertiary text-text-primary font-medium' : 'text-text-secondary hover:bg-bg-tertiary/50'}`}
          >
            <Home size={18} /> Dashboard
          </NavLink>
          
          <NavLink 
            to="/admin/users" 
            className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-bg-tertiary text-text-primary font-medium' : 'text-text-secondary hover:bg-bg-tertiary/50'}`}
          >
            <Users size={18} /> User Management
          </NavLink>
          
          <NavLink 
            to="/admin/content" 
            className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-bg-tertiary text-text-primary font-medium' : 'text-text-secondary hover:bg-bg-tertiary/50'}`}
          >
            <Database size={18} /> Global Content
          </NavLink>
          
          <NavLink 
            to="/admin/config" 
            className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-bg-tertiary text-text-primary font-medium' : 'text-text-secondary hover:bg-bg-tertiary/50'}`}
          >
            <Settings size={18} /> AI Config
          </NavLink>

          <NavLink 
            to="/admin/media" 
            className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-bg-tertiary text-text-primary font-medium' : 'text-text-secondary hover:bg-bg-tertiary/50'}`}
          >
            <Headphones size={18} /> Media Library
          </NavLink>

          <NavLink 
            to="/admin/storage" 
            className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-bg-tertiary text-text-primary font-medium' : 'text-text-secondary hover:bg-bg-tertiary/50'}`}
          >
            <HardDrive size={18} /> Storage
          </NavLink>

          <NavLink 
            to="/admin/logs" 
            className={({isActive}) => `flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-bg-tertiary text-text-primary font-medium' : 'text-text-secondary hover:bg-bg-tertiary/50'}`}
          >
            <BarChart2 size={18} /> System Logs
          </NavLink>

          <div className="mt-auto pt-4 border-t border-bg-tertiary">
            <NavLink 
              to="/admin/settings" 
              className={({isActive}) => `mb-2 flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-bg-tertiary text-text-primary font-medium' : 'text-text-secondary hover:bg-bg-tertiary/50'}`}
            >
              <Settings size={18} /> App Settings
            </NavLink>
            <NavLink 
              to="/home" 
              className="flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-text-muted hover:text-text-primary hover:bg-bg-tertiary/30"
            >
              <LogOut size={18} /> Exit Admin
            </NavLink>
          </div>
        </nav>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
