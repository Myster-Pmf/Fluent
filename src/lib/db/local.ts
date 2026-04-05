import { openDB, type IDBPDatabase } from 'idb';
import type {
  DailySession,
  Recording,
  Passage,
  Phrase,
  PodcastChunk,
  PodcastMeta,
  UserProgress,
  AppSettings,
} from '@/types';
import { DEFAULT_SETTINGS, DEFAULT_PASSAGES, DEFAULT_PHRASES } from '@/constants';
import { generateId, getTodayISO } from '@/lib/utils';

// ─── DB Version & Stores ──────────────────────────────────────────────────────

const DB_NAME = 'fluent';
const DB_VERSION = 1;

type FluentDB = IDBPDatabase;

let dbPromise: Promise<FluentDB> | null = null;

export function getLocalDB(): Promise<FluentDB> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Sessions
        if (!db.objectStoreNames.contains('sessions')) {
          const sessStore = db.createObjectStore('sessions', { keyPath: 'id' });
          sessStore.createIndex('by_date', 'date');
        }
        // Recordings
        if (!db.objectStoreNames.contains('recordings')) {
          const recStore = db.createObjectStore('recordings', { keyPath: 'id' });
          recStore.createIndex('by_date', 'createdAt');
          recStore.createIndex('by_type', 'type');
        }
        // Passages
        if (!db.objectStoreNames.contains('passages')) {
          const passStore = db.createObjectStore('passages', { keyPath: 'id' });
          passStore.createIndex('by_difficulty', 'difficulty');
        }
        // Phrases
        if (!db.objectStoreNames.contains('phrases')) {
          const phraseStore = db.createObjectStore('phrases', { keyPath: 'id' });
          phraseStore.createIndex('by_category', 'category');
        }
        // Podcast chunks
        if (!db.objectStoreNames.contains('podcast_chunks')) {
          const chunkStore = db.createObjectStore('podcast_chunks', { keyPath: 'id' });
          chunkStore.createIndex('by_podcast', 'podcastId');
        }
        // Podcast meta
        if (!db.objectStoreNames.contains('podcast_meta')) {
          db.createObjectStore('podcast_meta', { keyPath: 'id' });
        }
        // Settings
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
        // Progress
        if (!db.objectStoreNames.contains('progress')) {
          db.createObjectStore('progress', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

// ─── Initialization (seed default data) ──────────────────────────────────────

export async function initLocalDB(): Promise<void> {
  const db = await getLocalDB();

  // Seed settings if not present
  const existingSettings = await db.get('settings', 'app_settings');
  if (!existingSettings) {
    await db.put('settings', { key: 'app_settings', value: DEFAULT_SETTINGS });
  }

  // Seed progress if not present
  const existingProgress = await db.get('progress', 'local_user');
  if (!existingProgress) {
    const progress: UserProgress = {
      id: 'local_user',
      totalXp: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalSessionsCompleted: 0,
      totalMinutesPracticed: 0,
      level: 1,
      updatedAt: new Date(),
    };
    await db.put('progress', progress);
  }

  // Seed default passages if empty
  const passageCount = await db.count('passages');
  if (passageCount === 0) {
    const tx = db.transaction('passages', 'readwrite');
    for (const p of DEFAULT_PASSAGES) {
      const passage: Passage = {
        ...p,
        wordCount: p.content.split(/\s+/).length,
        keywords: [],
        doneCount: 0,
        isStarred: false,
        createdAt: new Date(),
      };
      await tx.store.put(passage);
    }
    await tx.done;
  }

  // Seed default phrases if empty
  const phraseCount = await db.count('phrases');
  if (phraseCount === 0) {
    const tx = db.transaction('phrases', 'readwrite');
    for (const p of DEFAULT_PHRASES) {
      const phrase: Phrase = {
        id: generateId(),
        category: p.category,
        phrase: p.phrase,
        usage: p.usage,
        isStarred: false,
        isSystemDefault: true,
        createdAt: new Date(),
      };
      await tx.store.put(phrase);
    }
    await tx.done;
  }
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<AppSettings> {
  const db = await getLocalDB();
  const record = await db.get('settings', 'app_settings');
  return record?.value ?? DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getLocalDB();
  await db.put('settings', { key: 'app_settings', value: settings });
}

// ─── Progress ─────────────────────────────────────────────────────────────────

export async function getProgress(): Promise<UserProgress> {
  const db = await getLocalDB();
  const progress = await db.get('progress', 'local_user');
  return progress ?? {
    id: 'local_user',
    totalXp: 0,
    currentStreak: 0,
    longestStreak: 0,
    totalSessionsCompleted: 0,
    totalMinutesPracticed: 0,
    level: 1,
    updatedAt: new Date(),
  };
}

export async function saveProgress(progress: UserProgress): Promise<void> {
  const db = await getLocalDB();
  await db.put('progress', { ...progress, updatedAt: new Date() });
}

// ─── Sessions ─────────────────────────────────────────────────────────────────

export async function getTodaySession(): Promise<DailySession | undefined> {
  const db = await getLocalDB();
  const today = getTodayISO();
  const all = await db.getAll('sessions');
  return all.find(s => s.date === today);
}

export async function getRecentSessions(days = 30): Promise<DailySession[]> {
  const db = await getLocalDB();
  const all = await db.getAll('sessions');
  return all
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, days);
}

export async function saveSession(session: DailySession): Promise<void> {
  const db = await getLocalDB();
  await db.put('sessions', session);
}

// ─── Recordings ───────────────────────────────────────────────────────────────

export async function getRecordings(limit = 50): Promise<Recording[]> {
  const db = await getLocalDB();
  const all = await db.getAll('recordings');
  return all
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

export async function saveRecording(recording: Recording): Promise<void> {
  const db = await getLocalDB();
  await db.put('recordings', recording);
}

export async function deleteRecording(id: string): Promise<void> {
  const db = await getLocalDB();
  await db.delete('recordings', id);
}

// ─── Passages ─────────────────────────────────────────────────────────────────

export async function getPassages(): Promise<Passage[]> {
  const db = await getLocalDB();
  return db.getAll('passages');
}

export async function savePassage(passage: Passage): Promise<void> {
  const db = await getLocalDB();
  await db.put('passages', passage);
}

export async function deletePassage(id: string): Promise<void> {
  const db = await getLocalDB();
  await db.delete('passages', id);
}

// ─── Phrases ──────────────────────────────────────────────────────────────────

export async function getPhrases(): Promise<Phrase[]> {
  const db = await getLocalDB();
  return db.getAll('phrases');
}

export async function savePhrase(phrase: Phrase): Promise<void> {
  const db = await getLocalDB();
  await db.put('phrases', phrase);
}

export async function savePhrases(phrases: Phrase[]): Promise<void> {
  const db = await getLocalDB();
  const tx = db.transaction('phrases', 'readwrite');
  for (const p of phrases) {
    await tx.store.put(p);
  }
  await tx.done;
}

export async function deletePhrase(id: string): Promise<void> {
  const db = await getLocalDB();
  await db.delete('phrases', id);
}

// ─── Podcast Chunks ───────────────────────────────────────────────────────────

export async function getPodcastList(): Promise<PodcastMeta[]> {
  const db = await getLocalDB();
  return db.getAll('podcast_meta');
}

export async function savePodcastMeta(meta: PodcastMeta): Promise<void> {
  const db = await getLocalDB();
  await db.put('podcast_meta', meta);
}

export async function deletePodcastMeta(id: string): Promise<void> {
  const db = await getLocalDB();
  await db.delete('podcast_meta', id);
}

export async function getPodcastChunks(podcastId: string): Promise<PodcastChunk[]> {
  const db = await getLocalDB();
  const all = await db.getAllFromIndex('podcast_chunks', 'by_podcast', podcastId);
  return all
    .sort((a, b) => a.chunkIndex - b.chunkIndex)
    .map(chunk => ({
      ...chunk,
      // Re-stamp MIME type — IDB can strip it on retrieval in some browsers
      blob: chunk.blob ? new Blob([chunk.blob], { type: 'audio/wav' }) : undefined,
    }));
}

export async function savePodcastChunk(chunk: PodcastChunk): Promise<void> {
  const db = await getLocalDB();
  await db.put('podcast_chunks', chunk);
}

export async function deletePodcastChunks(podcastId: string): Promise<void> {
  const db = await getLocalDB();
  const chunks = await getPodcastChunks(podcastId);
  const tx = db.transaction('podcast_chunks', 'readwrite');
  for (const chunk of chunks) {
    await tx.store.delete(chunk.id);
  }
  await tx.done;
}

// ─── Cleanup ──────────────────────────────────────────────────────────────────

export async function deleteOldRecordings(olderThanDays: number): Promise<number> {
  const db = await getLocalDB();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - olderThanDays);

  const all = await db.getAll('recordings');
  const toDelete = all.filter(r => new Date(r.createdAt) < cutoff);

  const tx = db.transaction('recordings', 'readwrite');
  for (const r of toDelete) {
    await tx.store.delete(r.id);
  }
  await tx.done;

  return toDelete.length;
}
