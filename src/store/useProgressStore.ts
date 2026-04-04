import { create } from 'zustand';
import type { UserProgress } from '@/types';
import { dataService } from '@/lib/dataService';
import { getLevelInfo } from '@/types';
import { getTodayISO, getStreakStatus } from '@/lib/utils';
import { XP_AWARDS } from '@/constants';

interface ProgressState {
  progress: UserProgress | null;
  isLoaded: boolean;
  
  loadProgress: () => Promise<void>;
  addXp: (amount: number) => Promise<void>;
  recordSessionComplete: (durationMinutes: number) => Promise<void>;
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  progress: null,
  isLoaded: false,

  loadProgress: async () => {
    try {
      const progress = await dataService.getProgress();
      set({ progress, isLoaded: true });
    } catch (e) {
      console.error('Failed to load progress', e);
      set({ isLoaded: true });
    }
  },

  addXp: async (amount: number) => {
    const { progress } = get();
    if (!progress) return;

    const newTotal = progress.totalXp + amount;
    const levelInfo = getLevelInfo(newTotal);

    const updated: UserProgress = {
      ...progress,
      totalXp: newTotal,
      level: levelInfo.level,
      updatedAt: new Date(),
    };

    try {
      await dataService.saveProgress(updated);
      set({ progress: updated });
    } catch (e) {
      console.error('Failed to save XP', e);
    }
  },

  recordSessionComplete: async (durationMinutes: number) => {
    const { progress } = get();
    if (!progress) return;

    const today = getTodayISO();
    let currentStreak = progress.currentStreak;
    let longestStreak = progress.longestStreak;
    
    // Streak logic
    const status = getStreakStatus(progress.lastSessionDate);
    if (status === 'broken' && progress.lastSessionDate !== today) {
      currentStreak = 1; // Restart streak
    } else if (progress.lastSessionDate !== today) {
      currentStreak += 1; // Increment streak
    }
    
    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
    }

    const updated: UserProgress = {
      ...progress,
      currentStreak,
      longestStreak,
      totalSessionsCompleted: progress.totalSessionsCompleted + 1,
      totalMinutesPracticed: progress.totalMinutesPracticed + durationMinutes,
      lastSessionDate: today,
      updatedAt: new Date(),
    };

    try {
      await dataService.saveProgress(updated);
      set({ progress: updated });

      // Add streak bonus XP if applicable
      if (currentStreak === 7) {
        get().addXp(XP_AWARDS.streak_7_days);
      } else if (currentStreak === 30) {
        get().addXp(XP_AWARDS.streak_30_days);
      }
    } catch (e) {
      console.error('Failed to update session progress', e);
    }
  },
}));
