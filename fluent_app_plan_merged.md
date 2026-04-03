# FLUENT — English Speaking Practice App
## Complete Product & Engineering Specification
### Version 2.0 — Merged Build Document

---

## TABLE OF CONTENTS

1. [Product Overview](#1-product-overview)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Design System](#4-design-system)
5. [App Architecture — Local vs Cloud Mode](#5-app-architecture--local-vs-cloud-mode)
6. [Database Schema](#6-database-schema)
7. [Screen-by-Screen Specification](#7-screen-by-screen-specification)
   - 7.1 Onboarding
   - 7.2 Home / Dashboard
   - 7.3 Today's Session
   - 7.4 Podcast Shadowing Module
   - 7.5 Passage Recitation Module
   - 7.6 Conversation Phrases Module
   - 7.7 Roleplay Module
   - 7.8 Progress & Stats
   - 7.9 Leaderboard
   - 7.10 Settings
8. [AI Integration Details](#8-ai-integration-details)
9. [Audio System](#9-audio-system)
10. [Gamification System](#10-gamification-system)
11. [Notifications](#11-notifications)
12. [Local Mode vs Cloud Mode Behavior](#12-local-mode-vs-cloud-mode-behavior)
13. [Admin Panel](#13-admin-panel)
14. [HuggingFace Dataset Storage](#14-huggingface-dataset-storage)
15. [Deployment Architecture](#15-deployment-architecture)
16. [Environment Variables & Config](#16-environment-variables--config)
17. [Implementation Order](#17-implementation-order)

---

## 1. PRODUCT OVERVIEW

**App Name:** Fluent

**Tagline:** Speak without thinking.

**What it is:** A daily 30-minute English speaking practice app that trains active recall, spoken fluency, and conversational confidence through structured modules: podcast shadowing, passage recitation, phrase study, and live AI roleplay.

**Target Users:** Non-native English speakers who can understand English well but struggle to speak it fluently in real time.

**Platforms:** Web app (React + Vite), works fully offline/locally, optionally connects to cloud DB (Turso SQLite) for multi-user leaderboard and sync.

**Two Modes:**
- **Local Mode** — No account needed. Everything stored in browser localStorage + IndexedDB. User provides their own API credentials. Perfect for personal use.
- **Cloud Mode** — User creates account (email/password or OAuth). Data stored in Turso SQLite. API calls proxied through server — users never touch API keys. Enables leaderboard, cross-device sync, streak backup.

---

## 2. TECH STACK

### Frontend

| Layer | Technology |
|---|---|
| Framework | React 18 + Vite |
| Language | TypeScript |
| Styling | Tailwind CSS v3 + CSS variables for theming |
| Routing | React Router v6 |
| State Management | Zustand (global store) |
| Animations | Framer Motion |
| Audio Recording | Web Audio API + MediaRecorder API |
| Audio Playback | Howler.js |
| Charts | Recharts |
| Icons | Lucide React |
| Date Utilities | date-fns |
| Form Handling | React Hook Form + Zod validation |
| Fonts | Google Fonts — Display: "Fraunces", Body: "DM Sans" |

### AI / APIs

| Purpose | Service |
|---|---|
| Passage generation, phrase generation, feedback | Any **OpenAI-compatible API** via `openai` npm package (lightning.ai recommended as it gives free $15 credits; also works with Groq, Together AI, Ollama, direct Anthropic, OpenAI) |
| Live roleplay conversation | **Gemini Live Audio API** via `@google/genai` JS SDK (WebSocket proxy in production) |
| Pronunciation scoring (optional) | Azure Cognitive Services Speech SDK OR Web Speech API (free, built-in) |

### Backend / Storage

| Layer | Technology |
|---|---|
| Cloud Database | Turso (SQLite at the edge) |
| ORM | Drizzle ORM |
| Auth | Lucia Auth OR Clerk (simple drop-in) |
| API Server | Hono.js (lightweight, edge-compatible) on Cloudflare Workers |
| Local Storage | localStorage (settings, streaks, XP) + IndexedDB via `idb` library (audio blobs, passages, phrases) |
| File Storage | Local: IndexedDB blobs. Cloud: **HuggingFace private dataset** (via REST API) |
| Frontend Deploy | **Vercel** (static site, CDN) |
| Backend Deploy | **Cloudflare Workers** (free tier; handles REST API + WebSocket proxy) |
| Runtime Config Cache | Cloudflare Workers KV |

### npm Packages (key additions)

```json
{
  "dependencies": {
    "openai": "^4.x",
    "@google/genai": "^0.x",
    "hono": "^4.x",
    "@libsql/client": "^0.x",
    "drizzle-orm": "^0.x",
    "jose": "^5.x"
  },
  "devDependencies": {
    "wrangler": "^3.x",
    "drizzle-kit": "^0.x"
  }
}
```

---

## 3. PROJECT STRUCTURE

```
fluent/
├── public/
│   └── assets/           # Static icons, splash images
├── src/
│   ├── components/
│   │   ├── ui/            # Button, Card, Modal, Badge, Tooltip, Spinner, Toggle
│   │   ├── layout/        # AppShell, Sidebar, TopBar, MobileNav
│   │   ├── audio/         # AudioPlayer, Waveform, RecordButton, PlaybackBar
│   │   ├── charts/        # ActivityHeatmap, StreakCalendar, XPProgressBar, CompletionRing
│   │   └── modules/       # PodcastPlayer, PassageReader, PhraseCard, RoleplayChat
│   ├── pages/
│   │   ├── Onboarding.tsx
│   │   ├── Home.tsx
│   │   ├── Session.tsx
│   │   ├── PodcastModule.tsx
│   │   ├── PassageModule.tsx
│   │   ├── PhrasesModule.tsx
│   │   ├── RoleplayModule.tsx
│   │   ├── Progress.tsx
│   │   ├── Leaderboard.tsx
│   │   └── Settings.tsx
│   ├── store/
│   │   ├── useAppStore.ts       # Global app state (theme, mode, user)
│   │   ├── useSessionStore.ts   # Active session state
│   │   ├── useProgressStore.ts  # XP, streaks, completions
│   │   └── useAudioStore.ts     # Recording/playback state
│   ├── lib/
│   │   ├── db/
│   │   │   ├── local.ts         # IndexedDB wrapper using idb
│   │   │   └── cloud.ts         # Turso/Drizzle client
│   │   ├── ai/
│   │   │   ├── client.ts        # OpenAI-compatible client factory
│   │   │   ├── textTasks.ts     # Passage gen, phrase gen, feedback
│   │   │   ├── geminiLive.ts    # Gemini Live WebSocket manager
│   │   │   └── prompts.ts       # All prompt templates centralized
│   │   ├── config.ts            # AI config reader (local vs production)
│   │   ├── audio.ts             # Recording, chunking, waveform utils
│   │   ├── chunker.ts           # Podcast audio chunking logic
│   │   └── utils.ts             # General helpers
│   ├── hooks/
│   │   ├── useRecorder.ts
│   │   ├── useAudioChunker.ts
│   │   ├── useTheme.ts
│   │   └── useSession.ts
│   ├── types/
│   │   └── index.ts             # All shared TypeScript interfaces
│   ├── constants/
│   │   └── index.ts             # Default phrases, scenario packs, prompt templates
│   └── App.tsx
├── server/                       # Hono.js API (cloud mode + admin)
│   ├── routes/
│   │   ├── auth.ts
│   │   ├── progress.ts
│   │   ├── leaderboard.ts
│   │   ├── files.ts
│   │   ├── gemini-proxy.ts      # WebSocket proxy for Gemini Live
│   │   └── admin/               # Admin panel API routes
│   ├── lib/
│   │   ├── huggingface.ts       # HuggingFace dataset storage helpers
│   │   └── storage.ts           # Storage routing (HF in prod, IndexedDB locally)
│   ├── db/
│   │   ├── schema.ts            # Drizzle schema
│   │   └── migrations/
│   └── index.ts
├── .env.local
├── .env.production
├── wrangler.toml
├── tailwind.config.ts
├── drizzle.config.ts
└── vite.config.ts
```

---

## 4. DESIGN SYSTEM

### 4.1 Visual Identity

**Aesthetic Direction:** Clean, editorial, warm-modern. Think of a premium language learning tool — not gamified-childish (no Duolingo-green), not cold-corporate. Uses generous white space, a warm accent color, strong typography contrast between display serif and body sans-serif.

**Feel:** Like a beautifully designed notebook meets a voice interface.

### 4.2 Color Palette

Define all colors as CSS variables in `src/index.css`:

```css
:root {
  /* Light Theme */
  --bg-primary: #F9F7F3;
  --bg-secondary: #EFEDE8;
  --bg-tertiary: #E3E0D8;
  --text-primary: #1A1814;
  --text-secondary: #6B6760;
  --text-muted: #A09D98;
  --accent: #E8673A;
  --accent-light: #FAEEE8;
  --accent-dark: #C4512C;
  --success: #3DAA72;
  --success-light: #E8F7EE;
  --warning: #E8A33A;
  --warning-light: #FDF4E3;
  --danger: #E84B3A;
  --shadow-sm: 0 1px 3px rgba(26,24,20,0.08);
  --shadow-md: 0 4px 16px rgba(26,24,20,0.10);
  --shadow-lg: 0 12px 40px rgba(26,24,20,0.14);
  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-xl: 28px;
}

[data-theme="dark"] {
  --bg-primary: #141210;
  --bg-secondary: #1E1C19;
  --bg-tertiary: #2A2825;
  --text-primary: #F2EFE8;
  --text-secondary: #9B9690;
  --text-muted: #5C5A56;
  --accent: #F07848;
  --accent-light: #2A1A12;
  --accent-dark: #D45E30;
  --success: #4DC486;
  --success-light: #0E2418;
  --warning: #F0B84A;
  --warning-light: #211700;
  --danger: #F05A4A;
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.3);
  --shadow-md: 0 4px 16px rgba(0,0,0,0.4);
  --shadow-lg: 0 12px 40px rgba(0,0,0,0.5);
}
```

### 4.3 Typography

```css
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,600;1,9..144,300&family=DM+Sans:wght@300;400;500;600&display=swap');

:root {
  --font-display: 'Fraunces', Georgia, serif;
  --font-body: 'DM Sans', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}
```

### 4.4 Component Design Rules

**Buttons:**
- Primary: `bg-accent text-white rounded-xl px-6 py-3 font-medium hover:bg-accent-dark transition-all shadow-sm active:scale-95`
- Secondary: `bg-bg-secondary text-text-primary border border-bg-tertiary rounded-xl px-6 py-3 hover:border-accent`
- Ghost: `text-accent hover:bg-accent-light rounded-xl px-4 py-2`
- Destructive: `bg-danger text-white rounded-xl px-6 py-3`
- Icon Button: `w-10 h-10 rounded-full bg-bg-secondary flex items-center justify-center hover:bg-bg-tertiary`
- All buttons: `active:scale-95 transition-all duration-150`

**Cards:**
- Standard: `bg-bg-secondary rounded-2xl p-5 shadow-sm border border-bg-tertiary/50`
- Elevated: `bg-bg-secondary rounded-2xl p-5 shadow-md`
- Active/Selected: `border-2 border-accent bg-accent-light`

**Inputs:**
- `bg-bg-secondary border border-bg-tertiary rounded-xl px-4 py-3 text-text-primary placeholder-text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-all`

**Modals:**
- Backdrop: `fixed inset-0 bg-black/40 backdrop-blur-sm`
- Panel: `bg-bg-primary rounded-3xl p-6 shadow-xl max-w-md w-full mx-4`
- Enter animation: Framer Motion `scale: 0.9 → 1, opacity: 0 → 1, duration: 0.2`

**Tags/Badges:**
- `text-xs font-medium px-2.5 py-1 rounded-full`
- Variants: accent, success, warning, muted

### 4.5 Animations & Motion

- **Page transitions:** Fade + slight Y translate (y: 8 → 0, opacity: 0 → 1, duration 0.3)
- **Module cards on home:** Staggered entrance (staggerChildren: 0.07)
- **Recording pulse:** CSS keyframe `pulse-ring` on the record button when active
- **Waveform:** Animated bars using requestAnimationFrame reading real audio data
- **XP gain:** Number counter animation (count up), then a subtle "burst" particle effect
- **Streak fire icon:** Subtle flicker animation on active streak days
- **Session completion:** Confetti burst using `canvas-confetti` library

### 4.6 Tailwind Config

```typescript
// tailwind.config.ts
export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: { primary: 'var(--bg-primary)', secondary: 'var(--bg-secondary)', tertiary: 'var(--bg-tertiary)' },
        text: { primary: 'var(--text-primary)', secondary: 'var(--text-secondary)', muted: 'var(--text-muted)' },
        accent: { DEFAULT: 'var(--accent)', light: 'var(--accent-light)', dark: 'var(--accent-dark)' },
        success: { DEFAULT: 'var(--success)', light: 'var(--success-light)' },
        warning: { DEFAULT: 'var(--warning)', light: 'var(--warning-light)' },
        danger: 'var(--danger)',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        body: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
      }
    }
  }
}
```

---

## 5. APP ARCHITECTURE — LOCAL VS CLOUD MODE

### Detection Logic

On app load, check `localStorage.getItem('fluent_mode')`:
- `null` or `'local'` → Local Mode
- `'cloud'` → Cloud Mode (requires auth token)

The `useAppStore` holds `mode: 'local' | 'cloud'` and all data operations go through a **unified data service layer** (`src/lib/dataService.ts`) that routes to either IndexedDB or Turso depending on mode. The UI is **identical in both modes** — mode only affects where data is persisted.

### AI Config Layer (`src/lib/config.ts`)

```typescript
export interface AIConfig {
  // OpenAI-compatible settings (for text tasks)
  baseURL: string;         // e.g. "https://lightning.ai/api/v1"
  apiKey: string;
  model: string;           // e.g. "anthropic/claude-sonnet-4-5"

  // Gemini Live (for roleplay only)
  geminiApiKey: string;
  geminiLiveModel: string; // e.g. "models/gemini-2.0-flash-live-001"
}

export function getAIConfig(): AIConfig {
  const mode = localStorage.getItem('fluent_mode');

  if (mode === 'local') {
    return {
      baseURL: localStorage.getItem('ai_base_url') ?? 'https://openrouter.ai/api/v1',
      apiKey: localStorage.getItem('ai_api_key') ?? '',
      model: localStorage.getItem('ai_model') ?? 'anthropic/claude-sonnet-4-5',
      geminiApiKey: localStorage.getItem('gemini_api_key') ?? '',
      geminiLiveModel: localStorage.getItem('gemini_live_model') ?? 'models/gemini-2.0-flash-live-001',
    };
  } else {
    // Production: config injected from server on app load
    // Keys never leave the server — only non-sensitive fields returned
    return window.__FLUENT_SERVER_CONFIG__ as AIConfig;
  }
}
```

In production, `window.__FLUENT_SERVER_CONFIG__` is populated by:
```
GET /api/config/public
→ Returns: { model, geminiLiveModel, features: {...} }
→ Does NOT return API keys
```

### OpenAI-Compatible Client (`src/lib/ai/client.ts`)

```typescript
import OpenAI from 'openai';
import { getAIConfig } from '../config';

export function getAIClient(): OpenAI {
  const config = getAIConfig();
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
    dangerouslyAllowBrowser: true,  // local mode only; production proxies via server
    defaultHeaders: config.extraHeaders ?? {},
  });
}
```

### Data Service Layer (`src/lib/dataService.ts`)

```typescript
export const dataService = {
  getProgress: () => mode === 'local' ? localDB.getProgress() : cloudDB.getProgress(),
  saveRecording: (blob, meta) => mode === 'local' ? localDB.saveRecording(blob, meta) : cloudDB.uploadRecording(blob, meta),
  // ... etc
}
```

---

## 6. DATABASE SCHEMA

### Local (IndexedDB via `idb` library)

Stores created in `openDB('fluent', 1)`:

```
Store: "sessions"          — daily session records
Store: "recordings"        — audio Blobs + metadata
Store: "passages"          — passage text content
Store: "phrases"           — phrase cards
Store: "podcast_chunks"    — chunked audio blobs
Store: "settings"          — user preferences
Store: "progress"          — XP, streaks, completed days
```

### Cloud (Turso / Drizzle Schema)

```typescript
// server/db/schema.ts

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  username: text('username').notNull().unique(),
  displayName: text('display_name'),
  avatarUrl: text('avatar_url'),
  passwordHash: text('password_hash'),
  role: text('role').default('user'),     // 'user' | 'admin'
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  date: text('date').notNull(),
  completedModules: text('completed_modules'),
  totalDurationSeconds: integer('total_duration_seconds'),
  xpEarned: integer('xp_earned').default(0),
  completionPercent: integer('completion_percent').default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const recordings = sqliteTable('recordings', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  sessionId: text('session_id').references(() => sessions.id),
  type: text('type').notNull(),           // 'passage_recitation' | 'passage_summary' | 'roleplay' | 'shadowing'
  fileUrl: text('file_url'),              // HuggingFace dataset URL
  durationSeconds: integer('duration_seconds'),
  metadata: text('metadata'),             // JSON: passage title, scenario name, etc.
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const passages = sqliteTable('passages', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id),
  title: text('title').notNull(),
  content: text('content').notNull(),
  difficulty: text('difficulty').notNull(),
  topic: text('topic'),
  wordCount: integer('word_count'),
  isSystemDefault: integer('is_system_default', { mode: 'boolean' }).default(false),
  isFeatured: integer('is_featured', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const phrases = sqliteTable('phrases', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id),
  category: text('category').notNull(),
  phrase: text('phrase').notNull(),
  usage: text('usage'),
  isStarred: integer('is_starred', { mode: 'boolean' }).default(false),
  isSystemDefault: integer('is_system_default', { mode: 'boolean' }).default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const podcastChunks = sqliteTable('podcast_chunks', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id),
  podcastName: text('podcast_name').notNull(),
  chunkIndex: integer('chunk_index').notNull(),
  totalChunks: integer('total_chunks').notNull(),
  durationSeconds: integer('duration_seconds'),
  fileUrl: text('file_url'),              // HuggingFace dataset URL
  transcript: text('transcript'),
  isCompleted: integer('is_completed', { mode: 'boolean' }).default(false),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
});

export const progress = sqliteTable('progress', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id).unique(),
  totalXp: integer('total_xp').default(0),
  currentStreak: integer('current_streak').default(0),
  longestStreak: integer('longest_streak').default(0),
  totalSessionsCompleted: integer('total_sessions_completed').default(0),
  totalMinutesPracticed: integer('total_minutes_practiced').default(0),
  lastSessionDate: text('last_session_date'),
  level: integer('level').default(1),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const leaderboard = sqliteTable('leaderboard', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id).unique(),
  username: text('username').notNull(),
  displayName: text('display_name'),
  avatarUrl: text('avatar_url'),
  weeklyXp: integer('weekly_xp').default(0),
  monthlyXp: integer('monthly_xp').default(0),
  allTimeXp: integer('all_time_xp').default(0),
  currentStreak: integer('current_streak').default(0),
  weekStartDate: text('week_start_date'),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});
```

---

## 7. SCREEN-BY-SCREEN SPECIFICATION

---

### 7.1 ONBOARDING (First Launch Only)

**Route:** `/onboarding`

**Purpose:** Collect user name, set mode preference, seed default data.

**Screens (step-by-step wizard, 4 steps):**

#### Step 1 — Welcome
- Full screen, centered
- Large display text (Fraunces): *"Speak without thinking."*
- Subtext (DM Sans): *"A daily 30-minute practice that makes English flow naturally."*
- Animated SVG illustration of sound waves/microphone in accent color
- Button: **"Get Started"** → Step 2
- Bottom small text: "Already have an account? Sign in" (cloud mode only)

#### Step 2 — What's your name?
- Heading: *"What should we call you?"*
- Single text input: placeholder "Your name or nickname"
- Small note: *"This shows on the leaderboard if you enable it."*
- Button: **"Continue"**

#### Step 3 — Choose your mode
- Heading: *"How do you want to use Fluent?"*
- Two option cards side by side:

  **Card A — Personal Mode**
  - Icon: device/laptop
  - Description: "Everything stays on this device. No account needed. You provide your own API keys."
  - Tag: "No signup required"

  **Card B — Community Mode**
  - Icon: globe/people
  - Description: "Sync across devices, join the leaderboard, back up your progress. No API keys needed."
  - Tag: "Free account"

- Selecting a card highlights it with accent border
- Button: **"Continue"**
- If Community selected → Step 3b: email + password sign-up form → Step 4
- If Local selected → Step 4 directly

#### Step 4 — Quick setup
- Heading: *"Set up your daily session"*
- Toggle row: "Daily reminder notification" (ON by default) + time picker (default 7:00 PM)
- Difficulty selector: **Beginner / Intermediate / Advanced** pills (default: Intermediate)
- Button: **"Start Practicing"** → navigate to `/`

**Onboarding stores:** `hasCompletedOnboarding: true`, `userName`, `mode`, `difficulty`, `reminderTime` to localStorage.

---

### 7.2 HOME / DASHBOARD

**Route:** `/`

**Layout:** Two-column on desktop (left: sidebar, right: content). Single column on mobile with bottom nav.

#### Sidebar (desktop, 260px wide, fixed)
- Top: "Fluent" wordmark in Fraunces italic + microphone icon in accent color
- User avatar (initials if no photo) + display name + level badge
- Navigation links: 🏠 Home · 🎯 Today's Session · 🎙️ Podcast · 📖 Passages · 💬 Phrases · 🎭 Roleplay · 📊 Progress · 🏆 Leaderboard · ⚙️ Settings
- Active state: accent color left border + bg-accent-light
- Bottom: Theme toggle (sun/moon) + mode indicator pill ("Local" or "Cloud")

#### Bottom Nav (mobile, fixed)
- 5 icons: Home, Session, Progress, Leaderboard, Settings
- Active: filled + accent color + small dot

#### Main Content Area

**Section 1 — Today's Overview Card**
- Greeting: *"Good morning, [Name] 👋"* in Fraunces
- Status subtext: "Your 30-minute session is ready." / "Session in progress." / "Today's session complete!"
- **"Start Today's Session"** button (accent, full width, 56px) — changes to "Continue" or "Session Complete ✓" accordingly
- Session progress bar: 4 segments (Podcast | Passage | Phrases | Roleplay) with fill % and checkmarks

**Section 2 — Stats Row (3 cards)**
- **Current Streak:** large number + 🔥 (with flicker animation if > 0) + "Longest: N days"
- **Total XP:** circular progress ring + "Level N — X XP to next level"
- **This Week:** "5 / 7 days" + mini 7-day pill bar (today = pulsing border)

**Section 3 — Activity Heatmap**
- GitHub-style 52×7 grid; each cell 8×8px rounded
- Empty: `--bg-tertiary` / Partial (1–2 modules): accent 40% / Full (4 modules): accent / Today: accent border ring
- Hover tooltip: date + modules + XP
- Built with pure SVG for fine control

**Section 4 — Quick Access Cards (2×2 grid)**
Each card: icon + title + subtext + status badge + arrow. Cards: Podcast Shadowing, Passage Practice, Conversation Phrases, Live Roleplay.

**Section 5 — Recent Recordings (last 3)**
- Date + type label + duration + play button
- "View all" → recordings list in Progress page

---

### 7.3 TODAY'S SESSION

**Route:** `/session`

**Purpose:** Guided flow through all 4 modules in sequence.

**Layout:** Full screen wizard with 4-segment progress bar at top + "X min left" timer.

**Session Flow:**
1. Check which modules are incomplete today
2. Present first incomplete module
3. On completion → micro-celebration card (XP gained, animated) → "Next" button
4. After all 4 → Session Complete screen

**Session Complete Screen:**
- Full-screen confetti (canvas-confetti)
- XP summary, time taken, streak update (animated flame if streak grew)
- Buttons: **"View Progress"** and **"Back to Home"**
- Auto-redirects to Home after 5 seconds

---

### 7.4 PODCAST SHADOWING MODULE

**Route:** `/podcast`

#### Add Podcast Modal (via Settings → Podcast section):
- File drop zone: `.mp3`, `.m4a`, `.wav`, `.ogg` up to 500MB
- Podcast name input (auto-fills from filename)
- Chunk size: **5 min / 10 min / 15 min** pill selector (default: 10 min)
- Button: **"Upload & Chunk"** → progress bar → success toast

**Chunking Logic (`src/lib/chunker.ts`):**
```typescript
// 1. Decode with AudioContext.decodeAudioData()
// 2. Slice AudioBuffer at fixed duration intervals
// 3. Re-encode each chunk as WAV via audiobuffer-to-wav
// 4. Save to IndexedDB (local) or HuggingFace dataset (cloud)
```

#### Podcast Module Main Screen:

**Audio Player:**
- Animated waveform visualization (AnalyserNode)
- Current / total time in monospace
- Playback speed: **0.5× · 0.75× · 1× · 1.25× · 1.5×** pill selector
- Controls: ⏮5s · ⏪15s · ▶/⏸ (64px accent circle) · ⏩15s · ⏭5s
- Seeker bar + Loop section button ("Set Loop" → "Loop Active 🔁" → "Clear Loop")

**Shadowing Mode:**
- Toggle: "Auto-pause every N seconds" (ON by default, stepper: 5/10/15/20 sec)
- When paused: mic icon pulses, user speaks, space/tap to resume
- Transcript toggle (if available): synced scrolling text

**Saved Moments:** "📌 Save This Segment" → collapsible list with timestamp + play button

**Bottom Action Bar:** ← Previous Chunk · **"Mark as Done ✓"** (accent) · Next Chunk →

**Empty state:** illustration + "No podcast loaded yet" + "Go to Settings to add one" button

---

### 7.5 PASSAGE RECITATION MODULE

**Route:** `/passages`

#### Passage List Screen:
- Header: "Passages" + "New Passage" (+) button
- Filter pills: All · Beginner · Intermediate · Advanced · My Passages
- Search input
- Passage cards: title (Fraunces) + preview + difficulty badge + word count + "Done N times" + star toggle

#### Create New Passage Modal (two tabs):

**AI Generate tab:**
- Topic input + Difficulty pills + Length pills (Short 80w / Medium 150w / Long 250w)
- **"Generate"** button → calls text AI
- Preview with "Regenerate" / "Save Passage" buttons

**Write Manually tab:** Title + large textarea + difficulty selector

#### Single Passage View — Three-Phase Flow:

**Phase 1: Read**
- Passage in DM Sans 18px / line-height 1.8
- Tap word → phonetic pronunciation + example sentence tooltip; mark as "hard" (amber)
- Hard Words row chips below passage
- **"Ready to Recite →"** button

**Phase 2: Recite**
- Passage shown; 80px circular record button (gray → red pulsing when recording)
- Live waveform while recording
- After recording: playback bar + **"Listen"** / **"Re-record"** / **"Save & Continue"** buttons
- Phase 2b: "Re-record a Section" — drag-select paragraph → "Record This Part" inline

**Phase 3: Summary**
- Passage hidden (blurred card)
- "💡 Show 3 Hints" → reveals 3 keyword chips
- Same record interface
- **"Finish Passage"** → +50 XP, inline completion card

---

### 7.6 CONVERSATION PHRASES MODULE

**Route:** `/phrases`

#### Phrase Library:
- Category filter tabs (horizontal scroll)
- Phrase cards: phrase text + italic example + category badge + star + "Practice" button
- **Study Mode:** full-screen card-flip flashcard mode (swipe or arrows); "Starred Only" toggle

#### Add Phrases Modal (two tabs):

**AI Generate tab:**
- Keywords/situation input + Count stepper (3–20) + Style pills (Formal/Casual/Mixed)
- **"Generate Phrases"** → checkbox list of results → "Add Selected (N)"
- Prompt: `Generate [count] English conversation phrases for: [keywords]. Return JSON: [{phrase, usage, category}]`

**Add Manually tab:** Phrase + Usage + Category

#### Daily Phrase Card (in session):
- One phrase at a time, large and centered
- Hidden usage → "Show Example" to reveal
- "✓ Got it" / "🔁 Practice Again"

---

### 7.7 ROLEPLAY MODULE

**Route:** `/roleplay`

#### Scenario Selection:
- Horizontal scroll of scenario pack cards: Daily Life / Work & Career / Travel / Social / Emergency / Custom
- Each pack expands to show scenario cards: title + your role + AI role + context preview + difficulty + "Play →"
- "Random Scenario" and "Create Custom Scenario" buttons

#### Pre-Roleplay Briefing Screen:
- Scenario card: title (Fraunces) + "Your Role" (accent-light box) + Context + Goal + Duration
- Starred phrases relevant to this category shown as chips
- "Tips for this scenario" expandable section
- **"Start Conversation"** button

#### Live Roleplay Screen:
- Scrollable conversation transcript (AI: left-aligned bg-secondary / User: right-aligned accent-light)
- Typing indicator (3-dot animation) when AI generating
- **Voice Control:** large 80px circle mic button
  - Idle: gray / Listening: accent + pulsing rings + waveform / AI speaking: mic disabled
  - Mode: "Hold to talk" or "Toggle" (user setting)
- Session timer in monospace (e.g. "3:42 / 7:00")
- "Mute AI" toggle + "End Session" button (danger/ghost)

#### Gemini Live Integration (`src/lib/ai/geminiLive.ts`):

```typescript
import { GoogleGenAI, Modality } from '@google/genai';

const SEND_SAMPLE_RATE = 16000;
const RECEIVE_SAMPLE_RATE = 24000;

export class GeminiLiveSession {
  private client: GoogleGenAI;
  private session: any = null;

  constructor(apiKey: string) {
    // Local mode: apiKey used directly
    // Production: class connects to Cloudflare Worker WS proxy instead
    this.client = new GoogleGenAI({ apiKey });
  }

  async connect(config: RoleplayConfig): Promise<void> {
    this.session = await this.client.live.connect({
      model: config.model ?? 'models/gemini-2.0-flash-live-001',
      config: {
        responseModalities: [Modality.AUDIO, Modality.TEXT],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName ?? 'Aoede' } }
        },
        systemInstruction: { parts: [{ text: buildSystemPrompt(config) }], role: 'user' }
      },
      callbacks: {
        onmessage: (msg) => this.handleMessage(msg),
        onerror: (e) => this.onError(new Error(e.message)),
      }
    });
    await this.startMicrophone();
  }
  // ... microphone streaming, audio playback, transcript collection
}

// In production, the browser connects to:
const wsUrl = mode === 'local'
  ? `wss://generativelanguage.googleapis.com/ws/...?key=${apiKey}`
  : `wss://${import.meta.env.VITE_API_BASE_URL}/gemini-proxy`;
```

**System prompt template:**
```
You are playing the role of: [AI_ROLE].
The user is playing: [USER_ROLE].
Scenario: [CONTEXT]
- Keep responses SHORT: 1–3 sentences per turn
- Speak at [difficulty-appropriate] pace and vocabulary
- Do NOT correct grammar mid-conversation
- If user is silent > 5 seconds, prompt with a question
```

#### Post-Roleplay Feedback Screen:
- AI-generated feedback via text AI (transcript → JSON):
  ```json
  { "strengths": [...], "improvements": [...], "betterPhrases": [...], "overallScore": 7, "encouragement": "..." }
  ```
- Rendered as 3 sections: ✅ Strengths · 💡 Improve · 📝 Better Phrases
- Stats: duration, turns taken, approx words spoken
- XP earned + "Done" / "Try Again" buttons
- Expandable full transcript

---

### 7.8 PROGRESS & STATS

**Route:** `/progress`

**Tabs:** Overview · Recordings · Streaks · Achievements

**Overview:** Stats grid (sessions, minutes, XP, streaks) + full activity heatmap + weekly bar chart (Recharts) + module completion donut chart + level progress bar

**Recordings:** Grouped by date; inline audio player (waveform + scrubber) + download + delete

**Streaks:** Giant streak number + full month calendar (empty/partial/full/missed circles) + monthly completion rate

**Achievements Grid:** 12 badges (locked = grayscale), each with icon + name + description + unlock date or in-progress bar

| Badge | Condition |
|---|---|
| 🔥 First Flame | Complete first session |
| 📅 Week Warrior | 7-day streak |
| 📅 Monthly Master | 30-day streak |
| 🎭 First Role | Complete first roleplay |
| 🎙️ Voice Unlocked | First passage recording |
| 📻 Podcast Pioneer | Shadow first chunk |
| 💬 Phrase Hunter | Star 20 phrases |
| 🏆 Top 10 | Reach top 10 weekly leaderboard |
| ⚡ Speed Learner | Complete session in < 25 min |
| 🎯 Perfect Week | Complete all 7 days in a week |
| 🌟 Level Up ×5 | Reach level 5 |
| 👑 Fluent | Reach level 20 |

---

### 7.9 LEADERBOARD

**Route:** `/leaderboard`

- Tabs: **This Week · This Month · All Time**
- **Your Rank Card** (pinned, accent left border): rank # + avatar + XP + rank change arrow (↑3 / ↓2)
- **Leaderboard List:** rank number (🥇🥈🥉 for top 3) + avatar + name + level badge + country flag + XP + streak (if > 3 days)
- Infinite scroll (20 per load) + username search bar

**Local Mode CTA Overlay:**
- List renders blurred (`filter: blur(4px)`)
- Overlay: "Join the community" + "Enable Community Mode" button + "Keep local mode" ghost link

---

### 7.10 SETTINGS

**Route:** `/settings`

---

**Profile:** Display name, avatar, username (cloud only), country flag, difficulty level

**Appearance:** Theme (Light/Dark/System) + font size + reduce motion toggle

**Session:** Daily duration pills + module order (drag-and-drop reorderable list) + auto-advance toggle + daily reminder toggle + time picker

**Podcast:** Manage Podcasts list + add podcast + default chunk duration + auto-play toggle

**Phrases:** Default category + phrases per session stepper + export CSV

**Roleplay:** Preferred scenario pack + conversation duration + voice input mode + AI speech speed + auto-play AI response

---

**AI Configuration** *(visible ONLY in Local Mode — completely hidden in Cloud Mode)*

**Subsection: Text AI**

Label: *"Used for passage generation, phrases, and post-roleplay feedback."*

- **API Base URL** — text input (placeholder: `https://openrouter.ai/api/v1`)
  - Preset chips: `OpenRouter` · `Groq` · `Ollama (local)` · `Anthropic direct` · `OpenAI`
- **API Key** — masked password input
  - Note: "Stored locally. Never sent to our servers."
- **Model Name** — text input with datalist:
  - `anthropic/claude-sonnet-4-5`, `anthropic/claude-haiku-4-5`, `openai/gpt-4o`, `openai/gpt-4o-mini`, `google/gemini-2.0-flash`, `meta-llama/llama-3.3-70b-instruct`, `mistralai/mistral-large`
- **Test Connection** button → minimal test call → ✅ "Connected" / ❌ "Failed: [error]"

**Subsection: Gemini Live**

Label: *"Required for live roleplay. Get a free key from aistudio.google.com"*

- **Gemini API Key** — masked input + link to AI Studio
- **Model** — text input (default: `models/gemini-2.0-flash-live-001`)
- **Voice** — dropdown: Zephyr / Puck / Charon / Kore / Fenrir / Aoede (default: Aoede)
- **Test Connection** button → 2-second test session

**Subsection: Storage**
- "Using X MB of local storage" label
- "Clear recordings > 30 days" button

---

**Data & Privacy:** Mode toggle (Local/Community) + Export JSON + Import JSON + Reset App (type "RESET" to confirm)

**Account (Cloud Mode only):** Email (read-only), change password link, sign out, delete account

**About:** App version + "Built with AI" + Privacy / Terms links

---

## 8. AI INTEGRATION DETAILS

### 8.1 Text AI (OpenAI-Compatible)

All passage generation, phrase generation, and roleplay feedback goes through `src/lib/ai/textTasks.ts` using the `openai` package pointed at whatever endpoint is configured.

**Passage Generation:**
```
System: You are a language learning content creator. Write clear, natural English passages at the specified difficulty level, suitable for spoken recitation practice.

User: Write a [difficulty] English passage about [topic]. Target: ~[wordCount] words. Natural rhythm for reading aloud. Extract 3 key keywords.
Return JSON: { "title": "", "content": "", "keywords": ["", "", ""] }
```

**Phrase Generation:**
```
System: You are an English conversation coach. Generate practical, natural phrases that non-native speakers can use in real conversations.

User: Generate [count] useful English phrases for: [keywords]. Style: [formal/casual/mixed].
Return JSON: [{ "phrase": "", "usage": "", "category": "" }]
```

**Roleplay Feedback:**
```
System: You are a friendly, encouraging English speaking coach.

User: Transcript: [TRANSCRIPT]. Scenario: [SCENARIO_CONTEXT].
Return JSON: {
  "strengths": ["...","..."],
  "improvements": ["...","..."],
  "betterPhrases": [{"used":"...","better":"..."}],
  "overallScore": 7,
  "encouragement": "..."
}
```

### 8.2 Gemini Live (Production WebSocket Proxy)

In production, the browser never calls Gemini directly — API key would be exposed. Traffic flows:

```
Browser ←WebSocket→ Cloudflare Worker (/gemini-proxy) ←WebSocket→ Gemini Live API
```

```typescript
// server/routes/gemini-proxy.ts
export async function handleGeminiProxy(request: Request, env: Env): Promise<Response> {
  const userId = await verifyAuth(request, env);
  if (!userId) return new Response('Unauthorized', { status: 401 });

  const allowed = await checkRoleplayRateLimit(userId, env);
  if (!allowed) return new Response('Rate limit exceeded', { status: 429 });

  const { 0: client, 1: server } = new WebSocketPair();
  server.accept();

  const geminiWs = new WebSocket(
    `wss://generativelanguage.googleapis.com/ws/...?key=${env.GEMINI_API_KEY}`
  );

  server.addEventListener('message', (e) => { if (geminiWs.readyState === WebSocket.OPEN) geminiWs.send(e.data); });
  geminiWs.addEventListener('message', (e) => server.send(e.data));

  await logRoleplaySession(userId, env);
  return new Response(null, { status: 101, webSocket: client });
}
```

---

## 9. AUDIO SYSTEM

### 9.1 Recording

```typescript
// MediaRecorder API, format: audio/webm;codecs=opus (fallback: audio/ogg;codecs=opus)
async function startRecording(): Promise<MediaRecorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
  // Collect chunks → on stop → assemble Blob → save
}
```

### 9.2 Waveform Visualization
- `AnalyserNode` → `getByteTimeDomainData()` per animation frame
- 60 bars on `<canvas>`, height mapped to amplitude
- Color: accent when recording, text-secondary when playing back

### 9.3 Podcast Chunking

```typescript
function sliceAudioBuffer(buffer: AudioBuffer, startSec: number, endSec: number): AudioBuffer {
  const sampleRate = buffer.sampleRate;
  const startSample = Math.floor(startSec * sampleRate);
  const endSample = Math.floor(endSec * sampleRate);
  const frameCount = endSample - startSample;
  const newBuffer = new AudioContext().createBuffer(buffer.numberOfChannels, frameCount, sampleRate);
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    newBuffer.copyToChannel(buffer.getChannelData(ch).slice(startSample, endSample), ch);
  }
  return newBuffer;
}
// Encode to WAV using audiobuffer-to-wav library
```

### 9.4 Storage
- **Local:** audio Blobs in IndexedDB `recordings` store (key: `rec_[timestamp]`)
- **Cloud:** uploaded to HuggingFace dataset via presigned URL; URL stored in Turso
- Warn user when IndexedDB usage > 500MB

---

## 10. GAMIFICATION SYSTEM

### XP Award Table

| Action | XP |
|---|---|
| Complete podcast chunk | +30 |
| Complete passage recitation | +30 |
| Complete passage summary | +20 |
| Complete phrase study (10 phrases) | +20 |
| Complete roleplay (5+ min) | +50 |
| Complete full session (all 4 modules) | +50 bonus |
| 7-day streak reached | +100 |
| 30-day streak reached | +500 |
| First time completing each module type | +25 |
| Unlock achievement | +25 each |

### Level Thresholds

| Level | XP Required | Title |
|---|---|---|
| 1 | 0 | Quiet Learner |
| 2 | 100 | Getting Started |
| 3 | 250 | Finding My Voice |
| 4 | 500 | Building Habits |
| 5 | 900 | Consistent Speaker |
| 7 | 1800 | Gaining Confidence |
| 10 | 4000 | Conversational |
| 15 | 9000 | Natural Speaker |
| 20 | 18000 | Fluent |

### Streak Logic
- Streak = consecutive days with at least 1 module completed
- Checked via `date-fns.isToday()` on app load
- Missed 2+ days → streak resets to 0

### Weekly Leaderboard Reset
- Every Monday 00:00 UTC, `weeklyXp` resets (cron on Cloudflare Workers)
- Previous week's top 3 get achievement tags on their profile

---

## 11. NOTIFICATIONS

### Web Push (PWA)
- Daily reminder: *"Your daily practice session is waiting 🎙️"*
- Streak alert at 8pm if not yet practiced: *"Don't break your [N]-day streak!"*
- Achievement unlock: *"You unlocked: [Badge Name]! 🏆"*

### In-App Toasts (react-hot-toast or sonner)
- XP earned: green toast, 2 seconds
- Module completion: green + checkmark
- Achievement: special animated toast with badge icon
- Error: red toast

---

## 12. LOCAL MODE VS CLOUD MODE BEHAVIOR

| Feature | Local Mode | Cloud Mode |
|---|---|---|
| User account | None (display name only) | Email + password |
| Data storage | localStorage + IndexedDB | Turso SQLite |
| File storage | IndexedDB blobs | HuggingFace dataset |
| Leaderboard | View only (blurred) | Full participation |
| Cross-device sync | ❌ | ✅ |
| Progress backup | Manual JSON export | Auto cloud backup |
| AI API keys | User provides in Settings | Server-proxied (admin-set, invisible to users) |
| AI Configuration section in Settings | ✅ Visible | ❌ Completely hidden |
| Rate limiting | None | Admin-configured per-user daily limits |

---

## 13. ADMIN PANEL

**Route:** `/admin` — separate from the main app

**Access Control:** `role: 'admin'` in users table. Unauthorized users redirected to `/`. First registered user gets admin role OR via CLI seed script.

**Visual Design:** Same design system but with deep navy/dark sidebar regardless of theme, to visually differentiate. "ADMIN" pill in accent color in top bar.

**Admin Sidebar:** 📊 Dashboard · 👥 Users · 🔧 AI Configuration · 🎵 Media Library · 📝 Content · 💾 Storage · 📋 Logs · ⚙️ App Settings

---

### 13.1 Admin Dashboard

**Stats cards:** Total users · Active today · Active this week · Total sessions (all time) · Total recordings stored · Storage used

**Charts:**
- Line chart: Daily active users (last 30 days)
- Bar chart: Sessions per day (last 14 days)
- Pie chart: Module completion breakdown

**Recent Activity Feed:** Auto-refreshes every 30s — last 20 events (session completions, joins, roleplay completions)

---

### 13.2 User Management (`/admin/users`)

**User Table Columns:** Avatar + Name + Username · Email · Role badge · Join date · Last active · Sessions count · Streak · Total XP · Status · Actions menu

**Per-user actions:** View profile · View recordings · View session logs · Promote/Demote admin · Suspend/Unsuspend (with reason) · Reset password · Delete account (type username to confirm)

**User Detail Page:** Profile panel + stats + activity heatmap + session log table + recordings list + danger zone

---

### 13.3 AI Configuration (`/admin/ai-config`)

**Section: Text AI (OpenAI-compatible)**
- API Base URL + preset chips
- API Key (masked, never shown after save — replace only)
- Model Name + datalist suggestions
- **Test Connection** (server-side call)
- **Save**
- Rate limits: max API calls/user/day · max passage gens/user/day

**Section: Gemini Live**
- Gemini API Key (masked)
- Default Model + Voice dropdown
- "Allow users to request different voices" toggle
- **Test Connection** (server-side) + **Save**
- Max roleplay minutes per user per day

**Section: Fallback / Error Handling**
- "Show API errors to users" toggle
- "Enable fallback model" toggle + fallback model input

---

### 13.4 Media Library (`/admin/media`)

**Admin Podcast Library:** Grid of podcast cards with name, duration, chunk count, category, "Visible to all users" toggle, and actions (edit, re-chunk, delete).

**Upload Podcast modal:** file drop + name + category + chunk duration + visibility (All users / Hidden draft) → chunks → saves to HuggingFace dataset

**User Podcast Uploads tab:** Table of all user uploads with admin delete capability + per-user storage breakdown

---

### 13.5 Content Management (`/admin/content`)

**Passages Tab:** Full table (system + user-created) with "Featured" toggle, edit, delete, bulk actions. Add system-default passages.

**Phrases Tab:** Same for phrases. Category management (add/rename/delete). Bulk CSV import.

---

### 13.6 Storage (`/admin/storage`)

**HuggingFace Config:**
- Dataset repo ID input (e.g. `your-org/fluent-app-data`, must be private)
- HuggingFace Token (masked after save, write access required)
- Test Connection + Save

**Storage Stats:** Total files + size · breakdown chart (Recordings vs Podcast chunks) · growth chart (last 30 days)

**File Browser:** Tree view of dataset structure with preview/download and bulk delete (files older than N days)

---

### 13.7 Logs (`/admin/logs`)

**Session Logs:** User · Date · Duration · Modules · XP · IP (hashed) — with date range + user filters + CSV export

**API Usage Logs:** Timestamp · User · API type · Operation · Token count · Status · Response time — with error rate chart

**Error Logs:** Timestamp · User · Error type · Message · Stack trace (expandable) · Mark resolved

---

### 13.8 App Settings (`/admin/settings`)

- App name + tagline
- Maintenance mode toggle + message textarea
- Allow new registrations toggle
- Leaderboard visibility toggle
- Max users (0 = unlimited)
- Welcome message (richtext)
- Default difficulty for new users
- Feature flags: Enable Podcast / Roleplay / Phrases / Leaderboard / Achievements

---

## 14. HUGGINGFACE DATASET STORAGE

### Why HuggingFace?
- Free for private datasets with generous storage
- Simple REST API — works directly from Cloudflare Workers
- Files served via HuggingFace CDN with auth token
- No infrastructure to manage

### File Structure

```
your-org/fluent-app-data/   (private HuggingFace dataset)
├── podcasts/
│   ├── admin/
│   │   └── {podcastId}/
│   │       ├── meta.json
│   │       ├── chunk_0.wav
│   │       └── chunk_1.wav ...
│   └── users/
│       └── {userId}/{podcastId}/
│           ├── meta.json
│           └── chunk_0.wav ...
└── recordings/
    └── {userId}/
        └── {recordingId}.webm
```

### API Helpers (`server/lib/huggingface.ts`)

```typescript
const HF_API = 'https://huggingface.co/api';
const HF_RAW = 'https://huggingface.co/datasets';

export async function uploadFile(
  config: HFConfig,
  path: string,
  content: ArrayBuffer,
  mimeType: string
): Promise<string> {
  const response = await fetch(`${HF_API}/datasets/${config.repoId}/upload/${path}`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${config.token}`, 'Content-Type': mimeType },
    body: content,
  });
  if (!response.ok) throw new Error(`HF upload failed: ${response.statusText}`);
  return `${HF_RAW}/${config.repoId}/resolve/main/${path}?token=${config.token}`;
}

export async function deleteFile(config: HFConfig, path: string): Promise<void> {
  await fetch(`${HF_API}/datasets/${config.repoId}/delete/${path}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${config.token}` },
  });
}

export async function listFiles(config: HFConfig, prefix: string): Promise<string[]> {
  const res = await fetch(
    `${HF_API}/datasets/${config.repoId}/tree/main/${prefix}`,
    { headers: { 'Authorization': `Bearer ${config.token}` } }
  );
  const data = await res.json();
  return data.map((f: any) => f.path);
}
```

---

## 15. DEPLOYMENT ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────┐
│                        USER'S BROWSER                        │
│    React App (Vite build, served from Vercel CDN)            │
└───────────────────┬─────────────────────────────────────────┘
                    │ REST API + WebSocket
                    ▼
┌─────────────────────────────────────────────────────────────┐
│              CLOUDFLARE WORKERS (free tier)                  │
│                                                              │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────────┐  │
│  │  Hono.js    │  │  Auth routes │  │ Gemini WS Proxy   │  │
│  │  REST API   │  │  (JWT)       │  │ /gemini-proxy     │  │
│  └──────┬──────┘  └──────┬───────┘  └────────┬──────────┘  │
│         │                │                    │              │
│  ┌──────▼──────┐  ┌──────▼───────┐  ┌────────▼──────────┐  │
│  │ Turso SQLite│  │  Workers KV  │  │  External APIs    │  │
│  │ (Drizzle)   │  │ (rate limits,│  │  ┌─ Gemini Live   │  │
│  │             │  │  config      │  │  ├─ OpenAI-compat  │  │
│  │             │  │  cache)      │  │  └─ HuggingFace   │  │
│  └─────────────┘  └──────────────┘  └───────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

**Why Vercel for frontend:** Free static hosting, global CDN, auto-deploy from GitHub.

**Why Cloudflare Workers for backend:** WebSocket support (required for Gemini Live proxy), no cold starts, free tier is generous, integrates natively with Turso and Workers KV.

**Why NOT Vercel for backend:** No WebSocket support, 10s timeout on free tier — too short for audio streaming.

### Cloudflare Workers Free Tier

| Resource | Free Limit |
|---|---|
| Requests | 100,000 / day |
| KV reads | 100,000 / day |
| KV writes | 1,000 / day |
| WebSockets | Unlimited |
| Workers KV storage | 1 GB |
| Upgrade cost | $5 / month (10M requests) |

### Deployment Steps

**Frontend (Vercel):**
```bash
# Connect GitHub repo to Vercel
# Build command: npm run build
# Output dir: dist
# Environment variables:
VITE_APP_MODE=cloud
VITE_API_BASE_URL=https://fluent-api.your-name.workers.dev
```

**Backend (Cloudflare Workers):**
```bash
npm install -g wrangler
wrangler login

# Create KV namespaces
wrangler kv:namespace create "APP_CONFIG"
wrangler kv:namespace create "RATE_LIMITS"

# Set secrets
wrangler secret put OPENAI_COMPAT_BASE_URL
wrangler secret put OPENAI_COMPAT_API_KEY
wrangler secret put OPENAI_COMPAT_MODEL
wrangler secret put GEMINI_API_KEY
wrangler secret put GEMINI_LIVE_MODEL
wrangler secret put GEMINI_VOICE
wrangler secret put TURSO_DATABASE_URL
wrangler secret put TURSO_AUTH_TOKEN
wrangler secret put HF_TOKEN
wrangler secret put HF_REPO_ID
wrangler secret put JWT_SECRET

wrangler deploy
```

**`wrangler.toml`:**
```toml
name = "fluent-api"
main = "server/index.ts"
compatibility_date = "2025-01-01"
compatibility_flags = ["nodejs_compat"]

[[kv_namespaces]]
binding = "APP_CONFIG"
id = "your-kv-namespace-id"

[[kv_namespaces]]
binding = "RATE_LIMITS"
id = "your-rate-limits-kv-id"

[vars]
APP_ENV = "production"
MAX_ROLEPLAY_MINUTES_PER_DAY = "30"
MAX_API_CALLS_PER_DAY = "50"
MAX_PASSAGE_GENS_PER_DAY = "10"
CORS_ORIGIN = "https://your-app.vercel.app"
```

**Database (Turso):**
```bash
brew install tursodatabase/tap/turso
turso db create fluent-db
turso db show fluent-db --url
turso db tokens create fluent-db
npx drizzle-kit push:sqlite
```

---

## 16. ENVIRONMENT VARIABLES & CONFIG

### Frontend `.env.local` (local development)
```env
VITE_APP_MODE=local
VITE_API_BASE_URL=http://localhost:8787
```

### Frontend `.env.production` (Vercel)
```env
VITE_APP_MODE=cloud
VITE_API_BASE_URL=https://fluent-api.your-name.workers.dev
```

### Cloudflare Worker Secrets (via `wrangler secret put`)
```
# AI — Text (OpenAI-compatible)
OPENAI_COMPAT_BASE_URL        # e.g. https://openrouter.ai/api/v1
OPENAI_COMPAT_API_KEY
OPENAI_COMPAT_MODEL           # e.g. anthropic/claude-sonnet-4-5

# AI — Gemini Live
GEMINI_API_KEY
GEMINI_LIVE_MODEL             # e.g. models/gemini-2.0-flash-live-001
GEMINI_VOICE                  # e.g. Aoede

# Database
TURSO_DATABASE_URL
TURSO_AUTH_TOKEN

# Storage
HF_TOKEN                      # HuggingFace write token
HF_REPO_ID                    # e.g. your-org/fluent-app-data

# Auth
JWT_SECRET                    # random 64-char string
```

---

## 17. IMPLEMENTATION ORDER

Build in this order to ensure dependencies are met:

1. **Setup** — Vite + React + TypeScript + Tailwind + routing + design tokens + fonts + theme toggle
2. **Local DB layer** — IndexedDB wrapper (`src/lib/db/local.ts`)
3. **Stores** — Zustand: app, session, progress, audio
4. **AI Config layer** — `src/lib/config.ts` (reads local storage vs server config)
5. **OpenAI-compat client** — `src/lib/ai/client.ts` factory + `src/lib/ai/textTasks.ts`
6. **Layout** — AppShell, Sidebar, TopBar, BottomNav, page transitions
7. **Onboarding** — 4-step wizard, stores preferences
8. **Home Dashboard** — Stats cards, heatmap, quick access cards
9. **Podcast Module** — Audio upload, chunking, player, shadowing mode
10. **Passage Module** — List, create (manual + AI), recitation phases, recording
11. **Phrases Module** — Library, study mode, AI generation
12. **Progress Page** — Stats, recordings list, streaks, achievements
13. **Gemini Live integration** — `src/lib/ai/geminiLive.ts` with `@google/genai` SDK
14. **Roleplay Module** — Scenario selection, live conversation, feedback screen
15. **Session Flow** — Unified session wrapper tying all 4 modules
16. **Gamification** — XP, levels, achievements, streak logic, confetti
17. **Notifications** — Service worker, push, toasts
18. **HuggingFace storage** — `server/lib/huggingface.ts` + `server/lib/storage.ts`
19. **Cloud Mode** — Hono server, Turso schema, auth, REST API routes, Gemini WS proxy
20. **Leaderboard** — Table, weekly/monthly/all-time, cloud sync, weekly cron reset
21. **Admin Panel** — All 8 subsections (dashboard, users, AI config, media, content, storage, logs, app settings)
22. **Settings** — All settings; AI config section visible in local mode only
23. **PWA** — Manifest, service worker, offline support
24. **Vercel + Workers deploy** — Deploy configs, wrangler.toml, end-to-end test (local mode → cloud mode → admin panel)
25. **Polish** — Animations, empty states, error states, loading skeletons, accessibility

---

*End of Specification — Fluent App v2.0 (merged)*
