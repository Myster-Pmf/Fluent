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
}

export type AppMode = 'local' | 'cloud';

export function getAppMode(): AppMode {
  // Always query localStorage first; this allows the user to switch modes locally
  const storedMode = localStorage.getItem('fluent_mode') as AppMode | null;
  if (storedMode === 'local' || storedMode === 'cloud') {
    return storedMode;
  }
  
  // Fallback to environment variable
  return (import.meta.env.VITE_APP_MODE as AppMode) || 'local';
}

export function getAPIURL(): string {
  return import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';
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
    };
  } else {
    // Production: config injected from server on app load
    // Keys never leave the server — only non-sensitive fields returned
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    return (w.__FLUENT_SERVER_CONFIG__ as AIConfig) || {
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
    };
  }
}
