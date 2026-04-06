/**
 * All AI prompt templates, centralized.
 */

export const PROMPTS = {
  // ─── Passage Generation ──────────────────────────────────────────────────────
  passageSystem: `You are a language learning content creator. Write clear, natural English passages at the specified difficulty level, suitable for spoken recitation practice. The passages should have natural rhythm and flow when read aloud.`,

  passageUser: (topic: string, difficulty: string, wordCount: number) =>
    `Write a ${difficulty} English passage about "${topic}". Target: ~${wordCount} words. Use natural rhythm for reading aloud. Focus on clear, vivid language.
    
Return JSON ONLY (no markdown, no explanation):
{"title": "", "content": "", "keywords": ["", "", ""]}`,

  // ─── Phrase Generation ────────────────────────────────────────────────────────
  phraseSystem: `You are an English conversation coach. Generate practical, natural phrases that non-native speakers can use in real conversations. Focus on phrases that sound natural and are actually used by native speakers.`,

  phraseUser: (keywords: string, count: number, style: string) =>
    `Generate ${count} useful English phrases for: "${keywords}". Style: ${style}.
    
Return JSON ONLY (no markdown):
[{"phrase": "", "usage": "", "category": ""}]`,

  // ─── Roleplay Feedback ────────────────────────────────────────────────────────
  feedbackSystem: `You are an expert English speaking coach. Analyze conversation transcripts and provide detailed, constructive feedback with specific scores to help learners improve their spoken English.`,

  feedbackUser: (transcript: string, scenarioContext: string) =>
    `Analyze this English conversation transcript from a language learner.

Scenario: ${scenarioContext}

Transcript:
${transcript}

Score the USER's performance only (not the AI) on these dimensions (1-10):
- grammarScore: correctness of grammar, sentence structure, verb tenses
- vocabularyScore: range and appropriateness of vocabulary, use of idiomatic expressions
- coherenceScore: logical flow, staying on topic, natural conversation progression
- overallScore: holistic overall performance (not just average — consider effort and context)

XP Rules:
- baseXp: 1 point per overall score point (score 7 → 7 XP, score 10 → 10 XP). Max 10.
- bonusXp: 0–20 extra XP awarded at your discretion for standout performance. Award bonus XP if the user excelled in all areas (e.g. all scores 8+), showed exceptional vocabulary, or made outstanding effort. Be generous but fair. 0 means no bonus.

Return JSON ONLY (no markdown, no explanation):
{
  "strengths": ["2-3 specific strengths with examples from transcript"],
  "improvements": ["2-3 specific, actionable improvements"],
  "betterPhrases": [{"used": "exact phrase user said", "better": "more natural/correct alternative"}],
  "grammarScore": 7,
  "vocabularyScore": 7,
  "coherenceScore": 7,
  "overallScore": 7,
  "bonusXp": 0,
  "encouragement": "personalized 1-2 sentence encouraging message addressing the user directly"
}`,

  // ─── Roleplay System ─────────────────────────────────────────────────────────
  roleplaySystem: (aiRole: string, userRole: string, context: string, difficulty: string) =>
    `You are playing the role of: ${aiRole}.
The user is playing: ${userRole}.
Scenario: ${context}

IMPORTANT RULES:
- Keep responses SHORT: 1-3 sentences per turn maximum
- Speak at ${difficulty}-appropriate pace and vocabulary
- Do NOT correct grammar mid-conversation — stay in character
- If user seems stuck, ask a natural follow-up question
- React naturally and authentically to what the user says
- Use contractions and casual language (unless playing a formal role)
- Stay in character throughout the entire conversation`,

  // ─── Word Pronunciation ───────────────────────────────────────────────────────
  wordInfoSystem: `You are an English language assistant. Provide concise phonetic pronunciation and a natural example sentence.`,

  wordInfoUser: (word: string) =>
    `For the word "${word}", provide:
Return JSON ONLY:
{"phonetic": "/pronunciation/", "example": "natural example sentence using the word"}`,
};
