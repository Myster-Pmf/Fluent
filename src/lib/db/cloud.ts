/**
 * Cloud DB client — thin wrapper around REST API calls to the Hono server.
 * Mirrors the interface from local.ts so dataService.ts can swap between them.
 */
import { getAPIURL, getGlobalLeaderboardAPIURL } from '@/lib/config';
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

// ─── HTTP Helper ──────────────────────────────────────────────────────────────

async function apiRequestWithBase<T>(
  baseURL: string,
  path: string,
  options?: RequestInit
): Promise<T> {
  const token = localStorage.getItem('fluent_auth_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options?.headers,
  };

  const res = await fetch(`${baseURL}${path}`, { ...options, headers });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(error.message || `API error ${res.status}`);
  }

  return res.json();
}

async function apiRequest<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  return apiRequestWithBase(getAPIURL(), path, options);
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export async function cloudLogin(email: string, password: string): Promise<{ token: string; user: { id: string; displayName: string; email: string; role: string } }> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function cloudRegister(
  email: string,
  password: string,
  displayName: string,
  username: string
): Promise<{ token: string; user: { id: string; displayName: string; email: string; role: string } }> {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName, username }),
  });
}

export async function cloudGetMe(): Promise<{ id: string; displayName: string; email: string; role: string }> {
  return apiRequest('/api/auth/me');
}

// ─── Progress ─────────────────────────────────────────────────────────────────

export async function cloudGetProgress(): Promise<UserProgress> {
  return apiRequest('/api/progress');
}

export async function cloudSaveProgress(progress: Partial<UserProgress>): Promise<UserProgress> {
  return apiRequest('/api/progress', {
    method: 'POST',
    body: JSON.stringify(progress),
  });
}

// ─── Sessions ─────────────────────────────────────────────────────────────────

export async function cloudGetTodaySession(): Promise<DailySession | null> {
  return apiRequest('/api/sessions/today');
}

export async function cloudGetRecentSessions(days = 30): Promise<DailySession[]> {
  return apiRequest(`/api/sessions?days=${days}`);
}

export async function cloudSaveSession(session: DailySession): Promise<DailySession> {
  return apiRequest('/api/sessions', {
    method: 'POST',
    body: JSON.stringify(session),
  });
}

// ─── Recordings ───────────────────────────────────────────────────────────────

export async function cloudGetRecordings(limit = 50): Promise<Recording[]> {
  return apiRequest(`/api/recordings?limit=${limit}`);
}

export async function cloudUploadRecording(
  blob: Blob,
  metadata: Recording['metadata'],
  type: Recording['type'],
  durationSeconds: number
): Promise<Recording> {
  const formData = new FormData();
  formData.append('file', blob, 'recording.webm');
  formData.append('type', type);
  formData.append('durationSeconds', String(durationSeconds));
  formData.append('metadata', JSON.stringify(metadata));

  const token = localStorage.getItem('fluent_auth_token');
  const res = await fetch(`${getAPIURL()}/api/files/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!res.ok) throw new Error('Upload failed');
  return res.json();
}

export async function cloudDeleteRecording(id: string): Promise<void> {
  await apiRequest(`/api/recordings/${id}`, { method: 'DELETE' });
}

// ─── Passages ─────────────────────────────────────────────────────────────────

export async function cloudGetPassages(): Promise<Passage[]> {
  return apiRequest('/api/passages');
}

export async function cloudSavePassage(passage: Passage): Promise<Passage> {
  return apiRequest('/api/passages', {
    method: 'POST',
    body: JSON.stringify(passage),
  });
}

export async function cloudDeletePassage(id: string): Promise<void> {
  await apiRequest(`/api/passages/${id}`, { method: 'DELETE' });
}

// ─── Phrases ──────────────────────────────────────────────────────────────────

export async function cloudGetPhrases(): Promise<Phrase[]> {
  return apiRequest('/api/phrases');
}

export async function cloudSavePhrase(phrase: Phrase): Promise<Phrase> {
  return apiRequest('/api/phrases', {
    method: 'POST',
    body: JSON.stringify(phrase),
  });
}

export async function cloudDeletePhrase(id: string): Promise<void> {
  await apiRequest(`/api/phrases/${id}`, { method: 'DELETE' });
}

// ─── Podcast ──────────────────────────────────────────────────────────────────

export async function cloudGetPodcastList(): Promise<PodcastMeta[]> {
  return apiRequest('/api/podcasts');
}

export async function cloudGetPodcastChunks(podcastId: string): Promise<PodcastChunk[]> {
  return apiRequest(`/api/podcasts/${podcastId}/chunks`);
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export async function cloudGetSettings(): Promise<AppSettings> {
  return apiRequest('/api/settings');
}

export async function cloudSaveSettings(settings: AppSettings): Promise<void> {
  await apiRequest('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

// ─── Leaderboard ──────────────────────────────────────────────────────────────

export async function cloudGetLeaderboard(
  period: LeaderboardPeriod,
  page = 0,
  limit = 20
): Promise<LeaderboardEntry[]> {
  return apiRequest(`/api/leaderboard?period=${period}&page=${page}&limit=${limit}`);
}

export async function cloudGetMyRank(period: LeaderboardPeriod): Promise<{ rank: number; entry: LeaderboardEntry }> {
  return apiRequest(`/api/leaderboard/me?period=${period}`);
}

export async function cloudGetCommunityLeaderboard(
  period: LeaderboardPeriod,
  page = 0,
  limit = 20
): Promise<LeaderboardEntry[]> {
  return apiRequestWithBase(
    getGlobalLeaderboardAPIURL(),
    `/api/leaderboard?period=${period}&page=${page}&limit=${limit}`,
  );
}

// ─── Server Config ────────────────────────────────────────────────────────────

export async function fetchServerConfig(): Promise<Record<string, unknown>> {
  return apiRequest('/api/config/public');
}
