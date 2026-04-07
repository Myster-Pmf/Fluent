/**
 * Unified data service layer.
 * All components call this — never touch local/cloud DB directly.
 * Routes to IndexedDB (local) or Hono REST API (cloud) based on current mode.
 */
import { getAppMode } from '@/lib/config';
import * as localDB from '@/lib/db/local';
import * as cloudDB from '@/lib/db/cloud';
import type {
  DailySession,
  Recording,
  Passage,
  Phrase,
  PodcastChunk,
  PodcastMeta,
  UserProgress,
  AppSettings,
  LeaderboardEntry,
  LeaderboardPeriod,
} from '@/types';
import { generateId, getTodayISO } from '@/lib/utils';

function isCloud(): boolean {
  return getAppMode() === 'cloud';
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export const dataService = {
  async getSettings(): Promise<AppSettings> {
    return isCloud() ? cloudDB.cloudGetSettings() : localDB.getSettings();
  },

  async saveSettings(settings: AppSettings): Promise<void> {
    if (isCloud()) {
      await cloudDB.cloudSaveSettings(settings);
    } else {
      await localDB.saveSettings(settings);
    }
  },

  // ─── Progress ── ───────────────────────────────────────────────────────────

  async getProgress(): Promise<UserProgress> {
    return isCloud() ? cloudDB.cloudGetProgress() : localDB.getProgress();
  },

  async saveProgress(progress: UserProgress): Promise<void> {
    if (isCloud()) {
      await cloudDB.cloudSaveProgress(progress);
    } else {
      await localDB.saveProgress(progress);
    }
  },

  async addXP(amount: number): Promise<UserProgress> {
    const progress = await this.getProgress();
    const updated: UserProgress = {
      ...progress,
      totalXp: progress.totalXp + amount,
      updatedAt: new Date(),
    };
    await this.saveProgress(updated);
    return updated;
  },

  // ─── Sessions ─────────────────────────────────────────────────────────────

  async getTodaySession(): Promise<DailySession | null> {
    if (isCloud()) return cloudDB.cloudGetTodaySession();
    const session = await localDB.getTodaySession();
    return session ?? null;
  },

  async getRecentSessions(days = 30): Promise<DailySession[]> {
    return isCloud() ? cloudDB.cloudGetRecentSessions(days) : localDB.getRecentSessions(days);
  },

  async saveSession(session: DailySession): Promise<void> {
    if (isCloud()) {
      await cloudDB.cloudSaveSession(session);
    } else {
      await localDB.saveSession(session);
    }
  },

  async getOrCreateTodaySession(): Promise<DailySession> {
    const existing = await this.getTodaySession();
    if (existing) return existing;

    const newSession: DailySession = {
      id: generateId(),
      date: getTodayISO(),
      completedModules: [],
      totalDurationSeconds: 0,
      xpEarned: 0,
      completionPercent: 0,
      createdAt: new Date(),
    };
    await this.saveSession(newSession);
    return newSession;
  },

  // ─── Recordings ───────────────────────────────────────────────────────────

  async getRecordings(limit = 50): Promise<Recording[]> {
    return isCloud() ? cloudDB.cloudGetRecordings(limit) : localDB.getRecordings(limit);
  },

  async saveRecording(recording: Recording): Promise<void> {
    if (isCloud() && recording.blob) {
      await cloudDB.cloudUploadRecording(
        recording.blob,
        recording.metadata,
        recording.type,
        recording.durationSeconds
      );
    } else {
      await localDB.saveRecording(recording);
    }
  },

  async deleteRecording(id: string): Promise<void> {
    if (isCloud()) {
      await cloudDB.cloudDeleteRecording(id);
    } else {
      await localDB.deleteRecording(id);
    }
  },

  // ─── Passages ─────────────────────────────────────────────────────────────

  async getPassages(): Promise<Passage[]> {
    return isCloud() ? cloudDB.cloudGetPassages() : localDB.getPassages();
  },

  async savePassage(passage: Passage): Promise<Passage> {
    if (isCloud()) {
      return cloudDB.cloudSavePassage(passage);
    } else {
      await localDB.savePassage(passage);
      return passage;
    }
  },

  async deletePassage(id: string): Promise<void> {
    if (isCloud()) {
      await cloudDB.cloudDeletePassage(id);
    } else {
      await localDB.deletePassage(id);
    }
  },

  // ─── Phrases ──────────────────────────────────────────────────────────────

  async getPhrases(): Promise<Phrase[]> {
    return isCloud() ? cloudDB.cloudGetPhrases() : localDB.getPhrases();
  },

  async savePhrase(phrase: Phrase): Promise<Phrase> {
    if (isCloud()) {
      return cloudDB.cloudSavePhrase(phrase);
    } else {
      await localDB.savePhrase(phrase);
      return phrase;
    }
  },

  async savePhrases(phrases: Phrase[]): Promise<void> {
    if (isCloud()) {
      await Promise.all(phrases.map(p => cloudDB.cloudSavePhrase(p)));
    } else {
      await localDB.savePhrases(phrases);
    }
  },

  async deletePhrase(id: string): Promise<void> {
    if (isCloud()) {
      await cloudDB.cloudDeletePhrase(id);
    } else {
      await localDB.deletePhrase(id);
    }
  },

  // ─── Podcasts ─────────────────────────────────────────────────────────────

  async getPodcastList(): Promise<PodcastMeta[]> {
    return isCloud() ? cloudDB.cloudGetPodcastList() : localDB.getPodcastList();
  },

  async savePodcastMeta(meta: PodcastMeta): Promise<void> {
    await localDB.savePodcastMeta(meta); // Always local for now
  },

  async deletePodcast(id: string): Promise<void> {
    await localDB.deletePodcastMeta(id);
    await localDB.deletePodcastChunks(id);
  },

  async getPodcastChunks(podcastId: string): Promise<PodcastChunk[]> {
    return isCloud()
      ? cloudDB.cloudGetPodcastChunks(podcastId)
      : localDB.getPodcastChunks(podcastId);
  },

  async savePodcastChunk(chunk: PodcastChunk): Promise<void> {
    await localDB.savePodcastChunk(chunk);
  },

  // ─── Leaderboard ──────────────────────────────────────────────────────────

  async getLeaderboard(period: LeaderboardPeriod, page = 0): Promise<LeaderboardEntry[]> {
    if (!isCloud()) return [];
    return cloudDB.cloudGetLeaderboard(period, page);
  },

  async getCommunityLeaderboard(period: LeaderboardPeriod, page = 0): Promise<LeaderboardEntry[]> {
    return cloudDB.cloudGetCommunityLeaderboard(period, page);
  },

  async getMyRank(period: LeaderboardPeriod): Promise<{ rank: number; entry: LeaderboardEntry } | null> {
    if (!isCloud()) return null;
    return cloudDB.cloudGetMyRank(period);
  },
};
