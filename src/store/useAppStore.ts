import { create } from 'zustand';
import { getAppMode } from '@/lib/config';
import type { User, AppMode, Theme, ServerConfig } from '@/types';

interface AppState {
  mode: AppMode;
  theme: Theme;
  user: User | null;
  isOnboarded: boolean;
  serverConfig: ServerConfig | null;

  setMode: (mode: AppMode) => void;
  setTheme: (theme: Theme) => void;
  setUser: (user: User | null) => void;
  markOnboarded: () => void;
  setServerConfig: (config: ServerConfig | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  mode: getAppMode(),
  theme: (localStorage.getItem('fluent_theme') as Theme) || 'system',
  user: localStorage.getItem('fluent_name')
    ? { 
        id: localStorage.getItem('fluent_mode') === 'cloud' ? 'cloud-pending' : 'local', 
        displayName: localStorage.getItem('fluent_name')!, 
        role: (localStorage.getItem('fluent_role') as 'user' | 'admin') || 'user', 
        createdAt: new Date() 
      }
    : null,
  isOnboarded: localStorage.getItem('fluent_onboarded') === 'true',
  serverConfig: null,

  setMode: (mode) => {
    localStorage.setItem('fluent_mode', mode);
    set({ mode });
  },
  
  setTheme: (theme) => {
    localStorage.setItem('fluent_theme', theme);
    set({ theme });
  },

  setUser: (user) => set({ user }),

  markOnboarded: () => {
    localStorage.setItem('fluent_onboarded', 'true');
    set({ isOnboarded: true });
  },

  setServerConfig: (config) => set({ serverConfig: config }),
}));
