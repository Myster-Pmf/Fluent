import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull(),
  username: text('username').notNull().unique(),
  role: text('role', { enum: ['user', 'admin'] }).default('user').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const userProgress = sqliteTable('user_progress', {
  userId: text('user_id').primaryKey().references(() => users.id),
  totalXp: integer('total_xp').default(0).notNull(),
  currentStreak: integer('current_streak').default(0).notNull(),
  longestStreak: integer('longest_streak').default(0).notNull(),
  totalSessionsCompleted: integer('total_sessions_completed').default(0).notNull(),
  totalMinutesPracticed: integer('total_minutes_practiced').default(0).notNull(),
  level: integer('level').default(1).notNull(),
  lastSessionDate: text('last_session_date'),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  date: text('date').notNull(), // yyyy-MM-dd
  completedModules: text('completed_modules', { mode: 'json' }).notNull(), // string[]
  totalDurationSeconds: integer('total_duration_seconds').notNull(),
  xpEarned: integer('xp_earned').notNull(),
  completionPercent: integer('completion_percent').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const recordings = sqliteTable('recordings', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  passageId: text('passage_id'),
  storageUrl: text('storage_url').notNull(),
  durationSeconds: integer('duration_seconds').notNull(),
  type: text('type').notNull(), // passage, podcast, phrase
  metadata: text('metadata', { mode: 'json' }), // JSON
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const passages = sqliteTable('passages', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  title: text('title').notNull(),
  content: text('content').notNull(),
  difficulty: text('difficulty').notNull(),
  topic: text('topic').notNull(),
  wordCount: integer('word_count').notNull(),
  keywords: text('keywords', { mode: 'json' }).notNull(),
  doneCount: integer('done_count').default(0).notNull(),
  isStarred: integer('is_starred', { mode: 'boolean' }).default(false).notNull(),
  isSystemDefault: integer('is_system_default', { mode: 'boolean' }).default(false).notNull(),
  isFeatured: integer('is_featured', { mode: 'boolean' }).default(false).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const phrases = sqliteTable('phrases', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  category: text('category').notNull(),
  phrase: text('phrase').notNull(),
  usage: text('usage').notNull(),
  isStarred: integer('is_starred', { mode: 'boolean' }).default(false).notNull(),
  isSystemDefault: integer('is_system_default', { mode: 'boolean' }).default(false).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});
