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

  feedbackUser: (transcript: string, scenarioContext: string, userTurnCount: number, durationSeconds: number) =>
    `Analyze this English conversation transcript from a language learner.

Scenario: ${scenarioContext}
Student turns: ${userTurnCount}
Duration: ${Math.round(durationSeconds / 60)} minute(s)

Transcript (Student = the learner, AI Partner = the practice partner):
${transcript}

IMPORTANT: Score ONLY the "Student" lines — ignore the "AI Partner" lines completely.
Base your scores on actual evidence from the transcript. Do NOT default to 7 — be accurate and honest.

Score dimensions (1-10, where 1=very poor, 5=average, 10=excellent):
- grammarScore: correctness of grammar, sentence structure, verb tenses in the student's lines
- vocabularyScore: range, variety and naturalness of vocabulary the student used
- coherenceScore: how well student's responses connected to what was said, logical flow, relevance
- overallScore: holistic performance considering all factors (not an average — your judgment)

Bonus XP (0-20): Award ONLY if student genuinely excelled. Award 0 for average performance.
- 1-10: slightly above average in one area
- 11-20: outstanding across multiple areas
- 0: average or below average

Return JSON ONLY (no markdown):
{
  "strengths": ["specific strength with a direct quote or example from the transcript"],
  "improvements": ["specific, actionable improvement with example of what to say instead"],
  "betterPhrases": [{"used": "exact words student said", "better": "more natural alternative"}],
  "grammarScore": 5,
  "vocabularyScore": 5,
  "coherenceScore": 5,
  "overallScore": 5,
  "bonusXp": 0,
  "encouragement": "honest, personalized 1-2 sentence message addressing the student directly"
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
