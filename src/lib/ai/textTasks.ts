import OpenAI from 'openai';
import { getAIClient, getModelName } from './client';
import { PROMPTS } from './prompts';
import type { Passage, Phrase, RoleplayFeedback, RoleplayMessage } from '@/types';
import { generateId } from '@/lib/utils';
import { getAIConfig } from '@/lib/config';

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
  const durationSeconds = messages.length > 1
    ? Math.round((messages[messages.length - 1].timestamp.getTime() - messages[0].timestamp.getTime()) / 1000)
    : 0;
  const userTurns = messages.filter(m => m.role === 'user');

  // Guard: if user said nothing meaningful, return minimal score immediately
  const userWords = userTurns.map(m => m.text.trim()).join(' ').split(/\s+/).filter(Boolean).length;
  if (userTurns.length === 0 || userWords < 5) {
    return {
      strengths: [],
      improvements: ['Try to actively participate — speak at least a few sentences in the conversation.'],
      betterPhrases: [],
      overallScore: 1,
      grammarScore: 1,
      vocabularyScore: 1,
      coherenceScore: 1,
      encouragement: 'It looks like the conversation was very short. Jump in and speak — every attempt counts!',
      transcript: messages,
      durationSeconds,
      turnCount: 0,
      xpEarned: 1,
      bonusXp: 0,
    };
  }

  const client = getAIClient();
  const model = getModelName();

  // Build transcript with clear role labels and include scenario role info
  const transcript = messages
    .map(m => `${m.role === 'user' ? 'Student' : 'AI Partner'}: ${m.text}`)
    .join('\n');

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: PROMPTS.feedbackSystem },
      { role: 'user', content: PROMPTS.feedbackUser(transcript, scenarioContext, userTurns.length, durationSeconds) },
    ],
    temperature: 0.4,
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

  // Clamp all scores strictly to 1-10
  const overallScore = Math.min(10, Math.max(1, Math.round(parsed.overallScore ?? 5)));
  const grammarScore = Math.min(10, Math.max(1, Math.round(parsed.grammarScore ?? 5)));
  const vocabularyScore = Math.min(10, Math.max(1, Math.round(parsed.vocabularyScore ?? 5)));
  const coherenceScore = Math.min(10, Math.max(1, Math.round(parsed.coherenceScore ?? 5)));

  // XP: 1 XP per overall score point (max 10), bonus 0-20 decided by AI
  const baseXp = overallScore;
  const bonusXp = Math.min(20, Math.max(0, Math.round(parsed.bonusXp ?? 0)));

  return {
    strengths: parsed.strengths ?? [],
    improvements: parsed.improvements ?? [],
    betterPhrases: parsed.betterPhrases ?? [],
    overallScore,
    grammarScore,
    vocabularyScore,
    coherenceScore,
    encouragement: parsed.encouragement ?? 'Keep practicing — every conversation makes you better!',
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

// ─── Response Hint Generation ─────────────────────────────────────────────────

/**
 * Generates a suggested response for the user based on the conversation so far.
 * Called in the background while AI is speaking during roleplay.
 */
export async function generateResponseHint(
  messages: RoleplayMessage[],
  scenario: { aiRole: string; userRole: string; context: string; goal: string },
): Promise<string> {
  const config = getAIConfig();

  if (!config.hintEnabled) {
    throw new Error('Hint provider not configured');
  }

  // Build a compact transcript of the last few messages
  const recentMessages = messages.slice(-6);
  const transcript = recentMessages
    .map(m => `${m.role === 'ai' ? scenario.aiRole : 'You'}: ${m.text}`)
    .join('\n');

  const systemPrompt = `You are a language learning assistant helping a student practice English conversation.
The student is playing the role of "${scenario.userRole}" speaking with "${scenario.aiRole}".
Context: ${scenario.context}
Goal: ${scenario.goal}

Your job: given the conversation so far, suggest a natural, contextually appropriate English response the student could say.
- Keep it conversational (1-3 sentences)
- Use natural, idiomatic English appropriate for the scenario
- Respond with ONLY the suggested response text — no explanation, no quotes, no prefix`;

  const userPrompt = `Here's the conversation so far:\n${transcript}\n\nSuggest what the student (${scenario.userRole}) should say next:`;

  let client: OpenAI;
  let model: string;

  if (config.hintProviderType === 'gemini') {
    const apiKey = config.hintApiKey || config.geminiApiKey;
    if (!apiKey) {
      throw new Error('Gemini hint API key not configured');
    }

    // Use Gemini via OpenAI-compatible endpoint
    client = new OpenAI({
      apiKey,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
      dangerouslyAllowBrowser: true,
    });
    model = config.hintModel || 'gemini-2.0-flash';
  } else {
    const apiKey = config.hintApiKey || config.apiKey;
    const baseURL = config.hintBaseURL || config.baseURL;
    const modelName = config.hintModel || config.model;

    if (!apiKey) {
      throw new Error('OpenAI-compatible API key not configured');
    }
    if (!baseURL) {
      throw new Error('OpenAI-compatible base URL not configured');
    }
    if (!modelName) {
      throw new Error('OpenAI-compatible model not configured');
    }

    // OpenAI-compatible
    client = new OpenAI({
      apiKey,
      baseURL,
      dangerouslyAllowBrowser: true,
    });
    model = modelName;
  }

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.7,
    max_tokens: 150,
  });

  return response.choices[0]?.message?.content?.trim() ?? '';
}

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
