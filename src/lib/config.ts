/// <reference types="vite/client" />

export interface AIConfig {
  // OpenAI-compatible settings (for text tasks)
  baseURL: string;
  apiKey: string;
  model: string;

  // Gemini Live (for roleplay only)
  geminiApiKey: string;
  geminiLiveModel: string;

  // Response Hint provider (for roleplay hint suggestions)
  hintEnabled: boolean;
  hintProviderType: 'openai' | 'gemini';
  hintApiKey: string;
  hintBaseURL: string;
  hintModel: string;

  // Transcript / Speech-to-Text (Whisper-compatible, e.g. Groq)
  transcriptEnabled: boolean;
  transcriptApiKey: string;
  transcriptBaseURL: string;
  transcriptModel: string;
}

export type AppMode = 'local' | 'cloud';

export function getAppMode(): AppMode {
  return import.meta.env.VITE_APP_MODE === 'cloud' ? 'cloud' : 'local';
}

export function getAPIURL(): string {
  return import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';
}

export function getGlobalLeaderboardAPIURL(): string {
  return (
    import.meta.env.VITE_GLOBAL_LEADERBOARD_API_BASE_URL ||
    import.meta.env.VITE_OFFICIAL_APP_API_BASE_URL ||
    getAPIURL()
  );
}

export function getAIConfig(): AIConfig {
  const mode = getAppMode();

  if (mode === 'local') {
    return {
      baseURL: localStorage.getItem('fluent_ai_base_url') || 'https://openrouter.ai/api/v1',
      apiKey: localStorage.getItem('fluent_ai_api_key') || '',
      model: localStorage.getItem('fluent_ai_model') || 'anthropic/claude-3-5-sonnet',
      geminiApiKey: localStorage.getItem('fluent_gemini_api_key') || '',
      geminiLiveModel: localStorage.getItem('fluent_gemini_live_model') || 'models/gemini-2.0-flash-live-001',
      hintEnabled: localStorage.getItem('fluent_hint_enabled') === 'true',
      hintProviderType: (localStorage.getItem('fluent_hint_provider_type') as 'openai' | 'gemini') || 'openai',
      hintApiKey: localStorage.getItem('fluent_hint_api_key') || '',
      hintBaseURL: localStorage.getItem('fluent_hint_base_url') || 'https://openrouter.ai/api/v1',
      hintModel: localStorage.getItem('fluent_hint_model') || '',
      transcriptEnabled: localStorage.getItem('fluent_transcript_enabled') === 'true',
      transcriptApiKey: localStorage.getItem('fluent_transcript_api_key') || '',
      transcriptBaseURL: localStorage.getItem('fluent_transcript_base_url') || 'https://api.groq.com/openai/v1',
      transcriptModel: localStorage.getItem('fluent_transcript_model') || 'whisper-large-v3-turbo',
    };
  }

  const windowWithConfig = window as Window & {
    __FLUENT_SERVER_CONFIG__?: AIConfig;
  };

  return windowWithConfig.__FLUENT_SERVER_CONFIG__ || {
    baseURL: '',
    apiKey: '',
    model: '',
    geminiApiKey: '',
    geminiLiveModel: '',
    hintEnabled: false,
    hintProviderType: 'openai',
    hintApiKey: '',
    hintBaseURL: '',
    hintModel: '',
    transcriptEnabled: false,
    transcriptApiKey: '',
    transcriptBaseURL: 'https://api.groq.com/openai/v1',
    transcriptModel: 'whisper-large-v3-turbo',
  };
}
