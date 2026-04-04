import { create } from 'zustand';
import type { DailySession, ModuleType } from '@/types';
import { dataService } from '@/lib/dataService';

interface SessionState {
  session: DailySession | null;
  activeModule: ModuleType | null;
  isSessionActive: boolean;
  
  initSession: () => Promise<void>;
  startSession: () => void;
  completeModule: (module: ModuleType, xp: number, durationSec: number) => Promise<void>;
  endSession: () => Promise<void>;
  updateSession: (session: DailySession) => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  session: null,
  activeModule: null,
  isSessionActive: false,

  initSession: async () => {
    const session = await dataService.getOrCreateTodaySession();
    set({ session });
  },

  startSession: () => {
    set({ isSessionActive: true });
  },

  completeModule: async (module, xp, durationSec) => {
    const { session } = get();
    if (!session) return;

    // Don't add if already completed
    if (session.completedModules.includes(module)) return;

    const updatedModules = [...session.completedModules, module];
    const completionPercent = Math.round((updatedModules.length / 4) * 100);

    const updated: DailySession = {
      ...session,
      completedModules: updatedModules,
      xpEarned: session.xpEarned + xp,
      totalDurationSeconds: session.totalDurationSeconds + durationSec,
      completionPercent,
    };

    await dataService.saveSession(updated);
    set({ session: updated });
  },

  endSession: async () => {
    set({ isSessionActive: false, activeModule: null });
  },

  updateSession: (session) => {
    set({ session });
  },
}));
