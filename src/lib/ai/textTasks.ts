import { getAIClient, getModelName } from './client';
import { PROMPTS } from './prompts';
import type { Passage, Phrase, RoleplayFeedback, RoleplayMessage } from '@/types';
import { generateId } from '@/lib/utils';

// ─── Passage Generation ───────────────────────────────────────────────────────

export interface GeneratePassageParams {
  topic: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  wordCount: 80 | 150 | 250;
}

export async function generatePassage(params: GeneratePassageParams): Promise<Omit<Passage, 'id' | 'userId' | 'isSystemDefault' | 'isFeatured' | 'doneCount' | 'isStarred' | 'createdAt'>> {
  const client = getAIClient();
  const model = getModelName();

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: PROMPTS.passageSystem },
      { role: 'user', content: PROMPTS.passageUser(params.topic, params.difficulty, params.wordCount) },
    ],
    temperature: 0.8,
    max_tokens: 1000,
    response_format: { type: 'json_object' },
  });

  const text = response.choices[0]?.message?.content ?? '{}';

  let parsed: { title?: string; content?: string; keywords?: string[] };
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Failed to parse AI response — please try again.');
  }

  if (!parsed.title || !parsed.content) {
    throw new Error('Incomplete AI response — please try again.');
  }

  const content = parsed.content;
  const wordCount = content.trim().split(/\s+/).length;

  return {
    title: parsed.title,
    content,
    difficulty: params.difficulty,
    topic: params.topic,
    wordCount,
    keywords: parsed.keywords ?? [],
  };
}

// ─── Phrase Generation ────────────────────────────────────────────────────────

export interface GeneratePhrasesParams {
  keywords: string;
  count: number;
  style: 'formal' | 'casual' | 'mixed';
}

export async function generatePhrases(params: GeneratePhrasesParams): Promise<Array<{ phrase: string; usage: string; category: string }>> {
  const client = getAIClient();
  const model = getModelName();

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: PROMPTS.phraseSystem },
      { role: 'user', content: PROMPTS.phraseUser(params.keywords, params.count, params.style) },
    ],
    temperature: 0.8,
    max_tokens: 2000,
    response_format: { type: 'json_object' },
  });

  const text = response.choices[0]?.message?.content ?? '[]';

  let parsed: Array<{ phrase?: string; usage?: string; category?: string }>;
  try {
    // The model may return {"phrases": [...]} or directly [...]
    const raw = JSON.parse(text);
    parsed = Array.isArray(raw) ? raw : (raw.phrases ?? raw.results ?? []);
  } catch {
    throw new Error('Failed to parse phrase response — please try again.');
  }

  return parsed
    .filter(p => p.phrase)
    .map(p => ({
      phrase: p.phrase!,
      usage: p.usage ?? 'General use.',
      category: p.category ?? 'General',
    }));
}

// ─── Roleplay Feedback ────────────────────────────────────────────────────────

export async function generateRoleplayFeedback(
  messages: RoleplayMessage[],
  scenarioContext: string
): Promise<RoleplayFeedback> {
  const client = getAIClient();
  const model = getModelName();

  const transcript = messages
    .map(m => `${m.role === 'user' ? 'User' : 'AI'}: ${m.text}`)
    .join('\n');

  const durationSeconds = messages.length > 0
    ? Math.round((messages[messages.length - 1].timestamp.getTime() - messages[0].timestamp.getTime()) / 1000)
    : 0;

  const userTurns = messages.filter(m => m.role === 'user');

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: PROMPTS.feedbackSystem },
      { role: 'user', content: PROMPTS.feedbackUser(transcript, scenarioContext) },
    ],
    temperature: 0.6,
    max_tokens: 1500,
    response_format: { type: 'json_object' },
  });

  const text = response.choices[0]?.message?.content ?? '{}';

  let parsed: {
    strengths?: string[];
    improvements?: string[];
    betterPhrases?: Array<{ used: string; better: string }>;
    overallScore?: number;
    grammarScore?: number;
    vocabularyScore?: number;
    coherenceScore?: number;
    bonusXp?: number;
    encouragement?: string;
  };

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Failed to parse feedback — please try again.');
  }

  const overallScore = Math.min(10, Math.max(1, parsed.overallScore ?? 7));
  const grammarScore = Math.min(10, Math.max(1, parsed.grammarScore ?? 7));
  const vocabularyScore = Math.min(10, Math.max(1, parsed.vocabularyScore ?? 7));
  const coherenceScore = Math.min(10, Math.max(1, parsed.coherenceScore ?? 7));

  // XP: 1 XP per overall score point (max 10), bonus 0-20 decided by AI
  const baseXp = overallScore; // score 7 → 7 XP, score 10 → 10 XP
  const bonusXp = Math.min(20, Math.max(0, parsed.bonusXp ?? 0));

  return {
    strengths: parsed.strengths ?? [],
    improvements: parsed.improvements ?? [],
    betterPhrases: parsed.betterPhrases ?? [],
    overallScore,
    grammarScore,
    vocabularyScore,
    coherenceScore,
    encouragement: parsed.encouragement ?? 'Great job practicing today!',
    transcript: messages,
    durationSeconds,
    turnCount: userTurns.length,
    xpEarned: baseXp,
    bonusXp,
  };
}

// ─── Word Info ────────────────────────────────────────────────────────────────

export async function getWordInfo(word: string): Promise<{ phonetic: string; example: string }> {
  const client = getAIClient();
  const model = getModelName();

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: PROMPTS.wordInfoSystem },
      { role: 'user', content: PROMPTS.wordInfoUser(word) },
    ],
    temperature: 0.3,
    max_tokens: 200,
    response_format: { type: 'json_object' },
  });

  const text = response.choices[0]?.message?.content ?? '{}';
  try {
    return JSON.parse(text);
  } catch {
    return { phonetic: `/${word}/`, example: `This is an example with the word "${word}".` };
  }
}

// ─── Connection Test ──────────────────────────────────────────────────────────

export async function testAIConnection(): Promise<{ success: boolean; model: string; error?: string }> {
  try {
    const client = getAIClient();
    const model = getModelName();

    const response = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: 'Say "OK" in one word.' }],
      max_tokens: 10,
    });

    const text = response.choices[0]?.message?.content ?? '';
    return { success: text.length > 0, model };
  } catch (error) {
    return {
      success: false,
      model: getModelName(),
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ─── Phrase to Phrase objects ─────────────────────────────────────────────────

export function toPhrasesObjects(
  raw: Array<{ phrase: string; usage: string; category: string }>
): Omit<Phrase, 'id' | 'userId' | 'createdAt'>[] {
  return raw.map(p => ({
    category: p.category,
    phrase: p.phrase,
    usage: p.usage,
    isStarred: false,
    isSystemDefault: false,
  }));
}

export { generateId };
