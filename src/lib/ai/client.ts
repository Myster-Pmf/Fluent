import OpenAI from 'openai';
import { getAIConfig, getAppMode } from '@/lib/config';
import { getAPIURL } from '@/lib/config';

/**
 * Returns an OpenAI-compatible client.
 * - Local mode: connects directly to user-configured endpoint
 * - Cloud mode: connects to our server which proxies the request
 */
export function getAIClient(): OpenAI {
  const mode = getAppMode();

  if (mode === 'local') {
    const config = getAIConfig();
    return new OpenAI({
      apiKey: config.apiKey || 'sk-no-key',
      baseURL: config.baseURL,
      dangerouslyAllowBrowser: true,
    });
  } else {
    // Cloud mode: proxy through our Hono server
    const token = localStorage.getItem('fluent_auth_token');
    return new OpenAI({
      apiKey: token || 'bearer-token',
      baseURL: `${getAPIURL()}/api/ai`,
      dangerouslyAllowBrowser: true,
      defaultHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }
}

export function getModelName(): string {
  const config = getAIConfig();
  return config.model || 'anthropic/claude-sonnet-4-5';
}

export function hasAIConfigured(): boolean {
  const mode = getAppMode();
  if (mode === 'cloud') return true; // Server handles it
  const config = getAIConfig();
  return Boolean(config.apiKey && config.baseURL && config.model);
}

export function hasGeminiConfigured(): boolean {
  const mode = getAppMode();
  if (mode === 'cloud') return true;
  const config = getAIConfig();
  return Boolean(config.geminiApiKey);
}
