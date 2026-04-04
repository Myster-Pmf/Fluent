import type {
  RoleplayScenarioPack,
  Achievement,
  LevelInfo,
  ModuleType,
  AppSettings,
} from '@/types';

// ─── XP Awards ────────────────────────────────────────────────────────────────

export const XP_AWARDS: Record<string, number> = {
  complete_podcast_chunk: 30,
  complete_passage_recitation: 30,
  complete_passage_summary: 20,
  complete_phrase_study: 20,
  complete_roleplay: 50,
  complete_full_session: 50,
  streak_7_days: 100,
  streak_30_days: 500,
  first_podcast: 25,
  first_passage: 25,
  first_phrases: 25,
  first_roleplay: 25,
  unlock_achievement: 25,
};

// ─── Level Thresholds ─────────────────────────────────────────────────────────

export const LEVELS: Array<{ level: number; xp: number; title: string }> = [
  { level: 1, xp: 0, title: 'Quiet Learner' },
  { level: 2, xp: 100, title: 'Getting Started' },
  { level: 3, xp: 250, title: 'Finding My Voice' },
  { level: 4, xp: 500, title: 'Building Habits' },
  { level: 5, xp: 900, title: 'Consistent Speaker' },
  { level: 6, xp: 1400, title: 'Growing Confidence' },
  { level: 7, xp: 1800, title: 'Gaining Confidence' },
  { level: 8, xp: 2500, title: 'Steady Progress' },
  { level: 9, xp: 3200, title: 'Near Conversational' },
  { level: 10, xp: 4000, title: 'Conversational' },
  { level: 12, xp: 5500, title: 'Fluent Learner' },
  { level: 15, xp: 9000, title: 'Natural Speaker' },
  { level: 18, xp: 14000, title: 'Advanced Speaker' },
  { level: 20, xp: 18000, title: 'Fluent' },
];

export function getLevelInfo(totalXp: number): LevelInfo {
  let currentLevel = LEVELS[0];
  let nextLevel = LEVELS[1];

  for (let i = 0; i < LEVELS.length - 1; i++) {
    if (totalXp >= LEVELS[i].xp && totalXp < LEVELS[i + 1].xp) {
      currentLevel = LEVELS[i];
      nextLevel = LEVELS[i + 1];
      break;
    }
    if (totalXp >= LEVELS[LEVELS.length - 1].xp) {
      currentLevel = LEVELS[LEVELS.length - 1];
      nextLevel = LEVELS[LEVELS.length - 1];
    }
  }

  const xpInLevel = totalXp - currentLevel.xp;
  const xpForLevel = nextLevel.xp - currentLevel.xp;
  const progressPercent = xpForLevel > 0 ? Math.min(100, (xpInLevel / xpForLevel) * 100) : 100;

  return {
    level: currentLevel.level,
    title: currentLevel.title,
    currentXP: totalXp,
    requiredXP: nextLevel.xp,
    xpForNext: nextLevel.xp - totalXp,
    progressPercent,
  };
};

// ─── Achievements ─────────────────────────────────────────────────────────────

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first_flame',
    icon: '🔥',
    name: 'First Flame',
    description: 'Complete your first session',
    condition: 'sessions_completed >= 1',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'week_warrior',
    icon: '📅',
    name: 'Week Warrior',
    description: 'Maintain a 7-day streak',
    condition: 'current_streak >= 7',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'monthly_master',
    icon: '🗓️',
    name: 'Monthly Master',
    description: 'Maintain a 30-day streak',
    condition: 'current_streak >= 30',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'first_role',
    icon: '🎭',
    name: 'First Role',
    description: 'Complete your first roleplay',
    condition: 'roleplay_completed >= 1',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'voice_unlocked',
    icon: '🎙️',
    name: 'Voice Unlocked',
    description: 'Record your first passage',
    condition: 'passage_recorded >= 1',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'podcast_pioneer',
    icon: '📻',
    name: 'Podcast Pioneer',
    description: 'Shadow your first podcast chunk',
    condition: 'podcast_chunk_completed >= 1',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'phrase_hunter',
    icon: '💬',
    name: 'Phrase Hunter',
    description: 'Star 20 conversation phrases',
    condition: 'starred_phrases >= 20',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'top_10',
    icon: '🏆',
    name: 'Top 10',
    description: 'Reach top 10 on the weekly leaderboard',
    condition: 'leaderboard_rank <= 10',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'speed_learner',
    icon: '⚡',
    name: 'Speed Learner',
    description: 'Complete a session in under 25 minutes',
    condition: 'session_duration < 1500',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'perfect_week',
    icon: '🎯',
    name: 'Perfect Week',
    description: 'Complete all 7 days in a week',
    condition: 'weekly_days_completed >= 7',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'level_5',
    icon: '🌟',
    name: 'Level Up ×5',
    description: 'Reach level 5',
    condition: 'level >= 5',
    xpReward: 25,
    isUnlocked: false,
  },
  {
    id: 'fluent',
    icon: '👑',
    name: 'Fluent',
    description: 'Reach level 20',
    condition: 'level >= 20',
    xpReward: 25,
    isUnlocked: false,
  },
];

// ─── Default Settings ─────────────────────────────────────────────────────────

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  difficulty: 'intermediate',
  notificationsEnabled: true,
  defaultVoice: 'Aoede',
  reminderTime: '19:00',
  dailyDurationMinutes: 30,
  moduleOrder: ['podcast', 'passage', 'phrases', 'roleplay'],
  autoAdvance: false,
  podcastChunkDurationMinutes: 10,
  podcastAutoPlay: false,
  phrasesPerSession: 10,
  defaultPhraseCategory: 'General',
  roleplayDurationMinutes: 7,
  roleplayVoiceInputMode: 'toggle',
  aiSpeechSpeed: 1,
  reduceMotion: false,
  fontSize: 'md',
};

// ─── Default Module Order ─────────────────────────────────────────────────────

export const MODULE_INFO: Record<ModuleType, { label: string; icon: string; description: string; route: string }> = {
  podcast: {
    label: 'Podcast Shadowing',
    icon: '🎙️',
    description: 'Listen and shadow native speaker audio',
    route: '/podcast',
  },
  passage: {
    label: 'Passage Recitation',
    icon: '📖',
    description: 'Read, recite, and summarize passages',
    route: '/passages',
  },
  phrases: {
    label: 'Conversation Phrases',
    icon: '💬',
    description: 'Study and practice conversation phrases',
    route: '/phrases',
  },
  roleplay: {
    label: 'Live Roleplay',
    icon: '🎭',
    description: 'Practice real conversations with AI',
    route: '/roleplay',
  },
};

// ─── Roleplay Scenario Packs ──────────────────────────────────────────────────

export const ROLEPLAY_SCENARIO_PACKS: RoleplayScenarioPack[] = [
  {
    id: 'daily-life',
    name: 'Daily Life',
    icon: '☀️',
    description: 'Everyday conversations and situations',
    scenarios: [
      {
        id: 'coffee-shop',
        packId: 'daily-life',
        title: 'At the Coffee Shop',
        userRole: 'Customer',
        aiRole: 'Barista',
        context: 'You\'re at a busy coffee shop ordering your morning drink and chatting with the barista.',
        goal: 'Order your drink, ask about the menu, and make small talk.',
        difficulty: 'beginner',
        durationMinutes: 5,
        relevantPhraseCategories: ['Greetings', 'Ordering', 'Small Talk'],
        tips: ['Use polite phrases like "Could I have..." or "I\'d like..."', 'Ask about their specials or recommendations'],
      },
      {
        id: 'grocery-store',
        packId: 'daily-life',
        title: 'At the Grocery Store',
        userRole: 'Shopper',
        aiRole: 'Store Employee',
        context: 'You\'re shopping for ingredients for a dinner party and need help finding items.',
        goal: 'Ask for help finding items, understand directions, and check availability.',
        difficulty: 'beginner',
        durationMinutes: 5,
        tips: ['Practice asking for directions within the store', 'Ask about alternatives if items are unavailable'],
      },
      {
        id: 'neighbors',
        packId: 'daily-life',
        title: 'Meeting Your Neighbor',
        userRole: 'New Resident',
        aiRole: 'Long-time Neighbor',
        context: 'You just moved into a new apartment and are meeting your neighbor in the hallway.',
        goal: 'Introduce yourself, learn about the neighborhood, exchange pleasantries.',
        difficulty: 'beginner',
        durationMinutes: 7,
        tips: ['Ask open-ended questions about the area', 'Share a little about yourself'],
      },
    ],
  },
  {
    id: 'work-career',
    name: 'Work & Career',
    icon: '💼',
    description: 'Professional conversations and office scenarios',
    scenarios: [
      {
        id: 'job-interview',
        packId: 'work-career',
        title: 'Job Interview',
        userRole: 'Job Candidate',
        aiRole: 'Hiring Manager',
        context: 'You\'re interviewing for a software developer position at a tech company.',
        goal: 'Answer interview questions confidently, ask thoughtful questions, sell your skills.',
        difficulty: 'advanced',
        durationMinutes: 10,
        relevantPhraseCategories: ['Professional', 'Confidence'],
        tips: ['Use the STAR method for behavioral questions', 'Prepare 2-3 questions to ask the interviewer'],
      },
      {
        id: 'team-meeting',
        packId: 'work-career',
        title: 'Team Meeting',
        userRole: 'Team Member',
        aiRole: 'Team Lead',
        context: 'Weekly team standup meeting where you discuss project progress and blockers.',
        goal: 'Present your progress clearly, raise blockers professionally, engage constructively.',
        difficulty: 'intermediate',
        durationMinutes: 7,
        tips: ['Be concise and specific about your work', 'Use phrases like "I\'m currently working on..." and "I\'m blocked by..."'],
      },
      {
        id: 'salary-negotiation',
        packId: 'work-career',
        title: 'Salary Negotiation',
        userRole: 'Employee',
        aiRole: 'HR Manager',
        context: 'Annual review where you\'re negotiating a raise based on your performance.',
        goal: 'Advocate for yourself professionally, justify your request with evidence.',
        difficulty: 'advanced',
        durationMinutes: 10,
        tips: ['Research market rates beforehand', 'Use specific achievements to justify your ask'],
      },
    ],
  },
  {
    id: 'travel',
    name: 'Travel',
    icon: '✈️',
    description: 'Navigating travel situations with confidence',
    scenarios: [
      {
        id: 'airport-checkin',
        packId: 'travel',
        title: 'Airport Check-in',
        userRole: 'Passenger',
        aiRole: 'Airline Agent',
        context: 'You\'re at the airport checking in for an international flight.',
        goal: 'Complete check-in, handle seat selection, ask about baggage policies.',
        difficulty: 'beginner',
        durationMinutes: 5,
        tips: ['Have your booking reference ready', 'Ask about upgrades or better seats politely'],
      },
      {
        id: 'hotel-checkin',
        packId: 'travel',
        title: 'Hotel Check-in',
        userRole: 'Guest',
        aiRole: 'Receptionist',
        context: 'You arrive at your hotel after a long journey and check in for a 3-night stay.',
        goal: 'Complete check-in, request amenities, ask about hotel facilities.',
        difficulty: 'beginner',
        durationMinutes: 7,
        tips: ['Ask about breakfast, checkout time, and local recommendations'],
      },
    ],
  },
  {
    id: 'social',
    name: 'Social',
    icon: '🤝',
    description: 'Social situations and making connections',
    scenarios: [
      {
        id: 'dinner-party',
        packId: 'social',
        title: 'Dinner Party Conversation',
        userRole: 'Guest',
        aiRole: 'Other Guest',
        context: 'You\'re at a friend\'s dinner party and meeting new people you don\'t know.',
        goal: 'Introduce yourself, keep conversation flowing, find common interests.',
        difficulty: 'intermediate',
        durationMinutes: 7,
        tips: ['Ask open-ended questions', 'Listen actively and build on what they say'],
      },
      {
        id: 'making-friends',
        packId: 'social',
        title: 'Making a New Friend',
        userRole: 'New Person',
        aiRole: 'Potential Friend',
        context: 'You\'ve just joined a book club and are getting to know another member.',
        goal: 'Share your interests, find common ground, make plans to meet again.',
        difficulty: 'beginner',
        durationMinutes: 7,
        tips: ['Share genuine interests', 'Ask follow-up questions to show curiosity'],
      },
    ],
  },
  {
    id: 'emergency',
    name: 'Emergency',
    icon: '🆘',
    description: 'Handle urgent situations in English',
    scenarios: [
      {
        id: 'doctor-visit',
        packId: 'emergency',
        title: 'Doctor Visit',
        userRole: 'Patient',
        aiRole: 'Doctor',
        context: 'You\'re feeling unwell and visiting a doctor for the first time.',
        goal: 'Describe symptoms clearly, understand medical advice, ask about treatment.',
        difficulty: 'intermediate',
        durationMinutes: 7,
        tips: ['Be specific about when symptoms started', 'Don\'t hesitate to ask for clarification'],
      },
      {
        id: 'lost-directions',
        packId: 'emergency',
        title: 'Lost & Asking for Directions',
        userRole: 'Lost Traveler',
        aiRole: 'Local Person',
        context: 'You\'re in an unfamiliar city and your phone is dead. You need to find your hotel.',
        goal: 'Explain your situation, understand directions, confirm you understood correctly.',
        difficulty: 'beginner',
        durationMinutes: 5,
        tips: ['Repeat back directions to confirm understanding', 'Ask for landmarks as reference points'],
      },
    ],
  },
  {
    id: 'custom',
    name: 'Custom',
    icon: '✨',
    description: 'Create your own scenario',
    scenarios: [],
  },
];

// ─── Default Phrases ──────────────────────────────────────────────────────────

export const DEFAULT_PHRASES: Array<{ category: string; phrase: string; usage: string }> = [
  // Greetings
  { category: 'Greetings', phrase: "Nice to meet you!", usage: "When meeting someone for the first time." },
  { category: 'Greetings', phrase: "How's it going?", usage: "Casual greeting asking about someone's wellbeing." },
  { category: 'Greetings', phrase: "Long time no see!", usage: "When meeting someone you haven't seen in a while." },
  { category: 'Greetings', phrase: "Good to see you again.", usage: "When meeting someone you already know." },
  { category: 'Greetings', phrase: "What have you been up to?", usage: "Asking what activities someone has been doing recently." },

  // Small Talk
  { category: 'Small Talk', phrase: "The weather's been crazy lately, hasn't it?", usage: "Starting a conversation about the weather." },
  { category: 'Small Talk', phrase: "Did you catch the game last night?", usage: "Asking about a sports event to start conversation." },
  { category: 'Small Talk', phrase: "Any plans for the weekend?", usage: "Asking about upcoming plans to keep conversation going." },
  { category: 'Small Talk', phrase: "I can't believe how fast time flies.", usage: "Commenting on how quickly time passes." },
  { category: 'Small Talk', phrase: "What do you do for fun?", usage: "Asking about someone's hobbies or interests." },

  // Agreeing & Disagreeing
  { category: 'Agreeing & Disagreeing', phrase: "That's exactly what I was thinking.", usage: "Expressing strong agreement with someone's point." },
  { category: 'Agreeing & Disagreeing', phrase: "I see where you're coming from, but...", usage: "Politely introducing a different perspective." },
  { category: 'Agreeing & Disagreeing', phrase: "You make a fair point.", usage: "Acknowledging someone else's valid argument." },
  { category: 'Agreeing & Disagreeing', phrase: "I'm not sure I agree with that.", usage: "Politely stating disagreement." },
  { category: 'Agreeing & Disagreeing', phrase: "That's one way to look at it.", usage: "Acknowledging a viewpoint without fully agreeing." },

  // Asking for Clarification
  { category: 'Clarification', phrase: "Could you elaborate on that?", usage: "Asking someone to explain something in more detail." },
  { category: 'Clarification', phrase: "Sorry, I didn't quite catch that.", usage: "Asking someone to repeat what they said." },
  { category: 'Clarification', phrase: "What do you mean by that?", usage: "Asking for the meaning of something said." },
  { category: 'Clarification', phrase: "Am I understanding you correctly?", usage: "Checking your understanding of what was said." },
  { category: 'Clarification', phrase: "Can you give me an example?", usage: "Requesting a concrete example to better understand." },

  // Professional
  { category: 'Professional', phrase: "I'd like to schedule a meeting to discuss this further.", usage: "Professionally requesting a meeting." },
  { category: 'Professional', phrase: "Could we circle back to that later?", usage: "Suggesting to return to a topic at a later time." },
  { category: 'Professional', phrase: "I'll follow up with you on that.", usage: "Promising to contact someone with more information." },
  { category: 'Professional', phrase: "Let me run that by my team first.", usage: "Saying you need to check with others before deciding." },
  { category: 'Professional', phrase: "Can we take this offline?", usage: "Suggesting to discuss something outside of a group meeting." },

  // Expressing Opinions
  { category: 'Opinions', phrase: "In my experience...", usage: "Introducing a point based on personal experience." },
  { category: 'Opinions', phrase: "From my perspective...", usage: "Stating your personal viewpoint." },
  { category: 'Opinions', phrase: "If you ask me...", usage: "Informal way to introduce an opinion." },
  { category: 'Opinions', phrase: "The way I see it...", usage: "Explaining your interpretation or viewpoint." },
  { category: 'Opinions', phrase: "It seems to me that...", usage: "Introducing an observation or opinion cautiously." },

  // Confidence
  { category: 'Confidence', phrase: "I'm confident that...", usage: "Expressing certainty about something." },
  { category: 'Confidence', phrase: "I can handle that.", usage: "Asserting your capability to deal with something." },
  { category: 'Confidence', phrase: "That's well within my abilities.", usage: "Saying something is within your skill set." },
  { category: 'Confidence', phrase: "Leave it to me.", usage: "Volunteering to take responsibility for something." },
  { category: 'Confidence', phrase: "I'm up for the challenge.", usage: "Accepting a difficult task enthusiastically." },

  // Empathy
  { category: 'Empathy', phrase: "That must be really tough for you.", usage: "Expressing sympathy for someone's difficult situation." },
  { category: 'Empathy', phrase: "I can imagine how you feel.", usage: "Showing understanding of someone's emotional state." },
  { category: 'Empathy', phrase: "I'm here if you need to talk.", usage: "Offering support and a listening ear." },
  { category: 'Empathy', phrase: "That sounds really frustrating.", usage: "Validating someone's feelings of frustration." },
  { category: 'Empathy', phrase: "You're not alone in this.", usage: "Reassuring someone they have support." },
];

// ─── Default Passages ─────────────────────────────────────────────────────────

export const DEFAULT_PASSAGES = [
  {
    id: 'passage-default-1',
    title: 'The Art of Active Listening',
    content: `Active listening is one of the most powerful skills you can develop. When we truly listen to someone, we give them the gift of our full attention — not just waiting for our turn to speak, but genuinely engaging with their words, emotions, and intent.

Most of us think we're good listeners. But research suggests that we retain only about 25% of what we hear. The rest gets lost to distraction, internal dialogue, and the habit of planning our next response while the other person is still talking.

To listen actively means to put away your phone, make eye contact, and resist the urge to interrupt. It means asking follow-up questions that show you understood. It means nodding, leaning in, and occasionally paraphrasing what you heard to confirm you got it right.

The rewards are remarkable. People feel understood. Conversations become deeper and more meaningful. Trust builds naturally. And ironically, people who listen well are often considered the most interesting people in the room — because they know how to make everyone else feel interesting.`,
    difficulty: 'intermediate' as const,
    topic: 'Communication',
    isSystemDefault: true,
    isFeatured: true,
  },
  {
    id: 'passage-default-2',
    title: 'Morning Routines of Successful People',
    content: `What you do in the first hour of your day sets the tone for everything that follows. Many of the world's most productive people share a surprising trait: they guard their mornings fiercely.

Some wake before sunrise to exercise. Others meditate, journal, or read. A few simply sit quietly with a cup of coffee before the noise of the day begins. The specific activity matters less than the intention behind it — the choice to start the day on your own terms, not in reaction to notifications and demands from others.

The science backs this up. Willpower and cognitive clarity tend to be highest in the morning. Tackling a meaningful task before distractions creep in creates momentum that carries through the day.

You don't need a dramatic overhaul. Start small. Wake up twenty minutes earlier. Step outside for fresh air. Write three things you're grateful for. These small acts, repeated daily, build a foundation of calm and purpose that transforms not just your mornings — but your life.`,
    difficulty: 'beginner' as const,
    topic: 'Productivity',
    isSystemDefault: true,
    isFeatured: true,
  },
  {
    id: 'passage-default-3',
    title: 'The Science of Language Learning',
    content: `Linguists have long debated the ideal method for acquiring a second language. For decades, classroom instruction dominated — grammar rules memorized, vocabulary drilled, dialogues recited. But modern research paints a more nuanced picture.

The most effective learners share certain habits. They consume massive amounts of comprehensible input — reading and listening to material that is slightly above their current level. They speak frequently, even when mistakes are inevitable. And crucially, they embrace discomfort.

Discomfort, it turns out, is where learning lives. When a new grammatical structure feels awkward, when you struggle to find a word mid-sentence, when you mispronounce something and must correct yourself — that's not failure. That's acquisition happening in real time.

The brain is remarkably plastic. With consistent exposure and practice, new neural pathways form around a second language. It becomes, gradually, natural. Not overnight. But surely, and with surprising speed if you lean into daily practice rather than waiting for perfect conditions that will never arrive.`,
    difficulty: 'advanced' as const,
    topic: 'Education',
    isSystemDefault: true,
    isFeatured: false,
  },
];

// ─── API Preset URLs ──────────────────────────────────────────────────────────

export const API_PRESETS: Array<{ label: string; url: string }> = [
  { label: 'OpenRouter', url: 'https://openrouter.ai/api/v1' },
  { label: 'Groq', url: 'https://api.groq.com/openai/v1' },
  { label: 'Ollama (local)', url: 'http://localhost:11434/v1' },
  { label: 'Anthropic', url: 'https://api.anthropic.com/v1' },
  { label: 'OpenAI', url: 'https://api.openai.com/v1' },
  { label: 'Together AI', url: 'https://api.together.xyz/v1' },
];

export const MODEL_SUGGESTIONS: string[] = [
  'anthropic/claude-sonnet-4-5',
  'anthropic/claude-haiku-4-5',
  'openai/gpt-4o',
  'openai/gpt-4o-mini',
  'google/gemini-2.0-flash',
  'meta-llama/llama-3.3-70b-instruct',
  'mistralai/mistral-large',
  'groq/llama-3.1-8b-instant',
];

export const GEMINI_VOICES = ['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede'];

export const PHRASE_CATEGORIES = [
  'Greetings',
  'Small Talk',
  'Agreeing & Disagreeing',
  'Clarification',
  'Professional',
  'Opinions',
  'Confidence',
  'Empathy',
  'Ordering',
  'Travel',
  'Emergency',
  'Humor',
  'Social Media',
  'Business',
  'General',
];
