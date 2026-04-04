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
  feedbackSystem: `You are a friendly, encouraging English speaking coach. Analyze conversation transcripts and provide constructive, specific feedback that helps learners improve their spoken English.`,

  feedbackUser: (transcript: string, scenarioContext: string) =>
    `Analyze this English conversation transcript.

Scenario: ${scenarioContext}

Transcript:
${transcript}

Return JSON ONLY (no markdown):
{
  "strengths": ["specific strength 1", "specific strength 2"],
  "improvements": ["specific improvement 1", "specific improvement 2"],
  "betterPhrases": [{"used": "phrase they used", "better": "more natural alternative"}],
  "overallScore": 7,
  "encouragement": "personalized encouraging message"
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
