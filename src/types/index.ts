// All shared TypeScript interfaces for the Fluent app

export type AppMode = 'local' | 'cloud';
export type Theme = 'light' | 'dark' | 'system';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type ModuleType = 'podcast' | 'passage' | 'phrases' | 'roleplay';

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email?: string;
  username?: string;
  displayName: string;
  avatarUrl?: string;
  role: 'user' | 'admin';
  createdAt: Date;
}

// ─── Session ──────────────────────────────────────────────────────────────────

export interface DailySession {
  id: string;
  userId?: string;
  date: string; // ISO date string YYYY-MM-DD
  completedModules: ModuleType[];
  totalDurationSeconds: number;
  xpEarned: number;
  completionPercent: number;
  createdAt: Date;
}

// ─── Recordings ───────────────────────────────────────────────────────────────

export type RecordingType = 'passage_recitation' | 'passage_summary' | 'roleplay' | 'shadowing';

export interface Recording {
  id: string;
  userId?: string;
  sessionId?: string;
  type: RecordingType;
  blob?: Blob;
  fileUrl?: string;
  durationSeconds: number;
  metadata: {
    title?: string;
    scenarioName?: string;
    passageId?: string;
    chunkIndex?: number;
  };
  createdAt: Date;
}

// ─── Passages ─────────────────────────────────────────────────────────────────

export interface Passage {
  id: string;
  userId?: string;
  title: string;
  content: string;
  difficulty: Difficulty;
  topic?: string;
  wordCount: number;
  keywords?: string[];
  isSystemDefault: boolean;
  isFeatured: boolean;
  doneCount: number;
  isStarred: boolean;
  createdAt: Date;
}

// ─── Phrases ──────────────────────────────────────────────────────────────────

export interface Phrase {
  id: string;
  userId?: string;
  category: string;
  phrase: string;
  usage?: string;
  isStarred: boolean;
  isSystemDefault: boolean;
  createdAt: Date;
}

// ─── Podcast Chunks ───────────────────────────────────────────────────────────

export interface PodcastMeta {
  id: string;
  userId?: string;
  name: string;
  // Lesson grouping (2 segments per lesson)
  sourcePodcastId?: string;   // The upload batch this lesson belongs to
  sourcePodcastName?: string; // The original file name before splitting
  lessonIndex?: number;       // 0-based index within the source upload
  totalLessons?: number;      // How many lessons in total from this upload
  totalChunks: number;        // Segments in this lesson (1 or 2)
  totalDurationSeconds?: number;
  chunkDurationMinutes: number;
  fileUrl?: string;
  category?: string;
  isAdminContent: boolean;
  createdAt: Date;
}

export interface PodcastChunk {
  id: string;
  podcastId: string;
  podcastName: string;
  // Lesson context
  sourcePodcastId?: string;
  sourcePodcastName?: string;
  lessonIndex?: number;
  totalLessons?: number;
  lessonTitle?: string;
  segmentInLesson?: number;   // 1 or 2
  chunkIndex: number;
  totalChunks: number;
  durationSeconds: number;
  blob?: Blob;
  fileUrl?: string;
  transcript?: string;
  isCompleted: boolean;
  completedAt?: Date;
}

// ─── Progress ─────────────────────────────────────────────────────────────────

export interface UserProgress {
  id: string;
  userId?: string;
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  totalSessionsCompleted: number;
  totalMinutesPracticed: number;
  lastSessionDate?: string;
  level: number;
  updatedAt: Date;
}

export interface LevelInfo {
  level: number;
  title: string;
  currentXP: number;
  requiredXP: number;
  xpForNext: number;
  progressPercent: number;
}

export function getLevelInfo(totalXp: number): LevelInfo {
  // Simple formula: level = floor(sqrt(totalXp / 100)) + 1
  // Meaning:
  // Lvl 1: 0 XP
  // Lvl 2: 100 XP
  // Lvl 3: 400 XP
  // Lvl 4: 900 XP
  const level = Math.floor(Math.sqrt(totalXp / 100)) + 1;
  const currentLevelBaseXp = Math.pow(level - 1, 2) * 100;
  const nextLevelBaseXp = Math.pow(level, 2) * 100;
  
  const xpIntoLevel = totalXp - currentLevelBaseXp;
  const xpRequiredForNext = nextLevelBaseXp - currentLevelBaseXp;
  const progressPercent = Math.min(100, Math.max(0, (xpIntoLevel / xpRequiredForNext) * 100));

  let title = "Beginner Speaker";
  if (level >= 3) title = "Confident Converser";
  if (level >= 6) title = "Fluent Speaker";
  if (level >= 10) title = "Master Orator";

  return {
    level,
    title,
    currentXP: totalXp,
    requiredXP: nextLevelBaseXp,
    xpForNext: nextLevelBaseXp - totalXp,
    progressPercent
  };
}

// ─── Achievements ─────────────────────────────────────────────────────────────

export interface Achievement {
  id: string;
  icon: string;
  name: string;
  description: string;
  condition: string;
  xpReward: number;
  unlockedAt?: Date;
  isUnlocked: boolean;
  progress?: number; // 0–1 for in-progress achievements
}

// ─── Leaderboard ──────────────────────────────────────────────────────────────

export type LeaderboardPeriod = 'daily' | 'weekly' | 'all_time';

export interface LeaderboardEntry {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  totalXp: number;
  weeklyXp?: number;
  monthlyXp?: number;
  allTimeXp?: number;
  currentStreak: number;
  rank: number;
  rankChange?: number;
  level: number;
}

// ─── Roleplay ─────────────────────────────────────────────────────────────────

export interface RoleplayScenarioPack {
  id: string;
  name: string;
  icon: string;
  description: string;
  scenarios: RoleplayScenario[];
}

export interface RoleplayScenario {
  id: string;
  packId: string;
  title: string;
  userRole: string;
  aiRole: string;
  context: string;
  goal: string;
  difficulty: Difficulty;
  durationMinutes: number;
  relevantPhraseCategories?: string[];
  tips?: string[];
}

export interface RoleplayMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  audio?: Blob;
  timestamp: Date;
}

export interface RoleplayFeedback {
  strengths: string[];
  improvements: string[];
  betterPhrases: Array<{ used: string; better: string }>;
  overallScore: number;        // 1-10
  grammarScore: number;        // 1-10
  vocabularyScore: number;     // 1-10
  coherenceScore: number;      // 1-10
  encouragement: string;
  transcript: RoleplayMessage[];
  durationSeconds: number;
  turnCount: number;
  xpEarned: number;            // base XP from score
  bonusXp: number;             // bonus for exceptional performance
}

// ─── AI Config ────────────────────────────────────────────────────────────────

export interface AIConfig {
  baseURL: string;
  apiKey: string;
  model: string;
  geminiApiKey: string;
  geminiLiveModel: string;
  geminiVoice?: string;
}

export interface ServerConfig {
  model: string;
  geminiLiveModel: string;
  geminiVoice: string;
  features: {
    podcast: boolean;
    roleplay: boolean;
    phrases: boolean;
    leaderboard: boolean;
    achievements: boolean;
  };
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export interface AppSettings {
  theme: Theme;
  difficulty: Difficulty;
  notificationsEnabled: boolean;
  defaultVoice: string;
  reminderTime: string; // "HH:MM"
  dailyDurationMinutes: number;
  moduleOrder: ModuleType[];
  autoAdvance: boolean;
  podcastChunkDurationMinutes: number;
  podcastAutoPlay: boolean;
  phrasesPerSession: number;
  defaultPhraseCategory: string;
  roleplayDurationMinutes: number;
  roleplayVoiceInputMode: 'hold' | 'toggle';
  aiSpeechSpeed: number;
  reduceMotion: boolean;
  fontSize: 'sm' | 'md' | 'lg';
}

// ─── XP Events ────────────────────────────────────────────────────────────────

export interface XPEvent {
  amount: number;
  reason: string;
  timestamp: Date;
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export interface AdminStats {
  totalUsers: number;
  activeToday: number;
  activeThisWeek: number;
  totalSessions: number;
  totalRecordings: number;
  storageUsedMB: number;
}

export interface AdminUser extends User {
  lastActiveAt?: Date;
  sessionsCount: number;
  currentStreak: number;
  totalXp: number;
  status: 'active' | 'suspended';
}

export interface APIUsageLog {
  id: string;
  userId: string;
  username: string;
  apiType: 'text' | 'gemini';
  operation: string;
  tokenCount?: number;
  status: 'success' | 'error';
  responseTimeMs: number;
  createdAt: Date;
}

export interface ErrorLog {
  id: string;
  userId?: string;
  errorType: string;
  message: string;
  stack?: string;
  resolved: boolean;
  createdAt: Date;
}


