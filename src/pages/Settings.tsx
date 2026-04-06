import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Toggle';
import { useAppStore } from '@/store/useAppStore';
import { dataService } from '@/lib/dataService';
import type { AppSettings } from '@/types';
import { toast } from 'sonner';
import { getAIConfig } from '@/lib/config';
import { LogOut, User, Palette } from 'lucide-react';

export function Settings() {
  const { mode, user, setUser } = useAppStore();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [aiConfig, setAiConfig] = useState({
    apiKey: '', baseURL: '', model: '',
    geminiApiKey: '', geminiLiveModel: '',
    hintEnabled: false, hintProviderType: 'openai' as 'openai' | 'gemini',
    hintApiKey: '', hintBaseURL: '', hintModel: '',
  });
  const [displayName, setDisplayName] = useState(user?.displayName || '');

  useEffect(() => {
    dataService.getSettings().then(setSettings);
    if (mode === 'local') {
      setAiConfig(getAIConfig());
    }
  }, [mode]);

  useEffect(() => {
    setDisplayName(user?.displayName || '');
  }, [user]);

  const handleSaveApp = async () => {
    if (settings) {
      await dataService.saveSettings(settings);
      toast.success('App settings saved');
    }
  };

  const handleSaveProfile = () => {
    if (!displayName.trim()) return;
    localStorage.setItem('fluent_name', displayName.trim());
    setUser({ ...(user!), displayName: displayName.trim() });
    toast.success('Display name updated');
  };

  const handleSaveAI = () => {
    localStorage.setItem('fluent_ai_api_key', aiConfig.apiKey);
    localStorage.setItem('fluent_ai_base_url', aiConfig.baseURL);
    localStorage.setItem('fluent_ai_model', aiConfig.model);
    localStorage.setItem('fluent_gemini_api_key', aiConfig.geminiApiKey);
    localStorage.setItem('fluent_gemini_live_model', aiConfig.geminiLiveModel);
    localStorage.setItem('fluent_hint_enabled', String(aiConfig.hintEnabled));
    localStorage.setItem('fluent_hint_provider_type', aiConfig.hintProviderType);
    localStorage.setItem('fluent_hint_api_key', aiConfig.hintApiKey);
    localStorage.setItem('fluent_hint_base_url', aiConfig.hintBaseURL);
    localStorage.setItem('fluent_hint_model', aiConfig.hintModel);
    toast.success('AI configuration saved');
  };

  const handleSignOut = () => {
    if (confirm('Are you sure you want to sign out and reset the app? All local data will be cleared.')) {
      localStorage.clear();
      indexedDB.deleteDatabase('fluent');
      window.location.href = '/';
    }
  };

  if (!settings) return null;

  return (
    <div className="mx-auto max-w-3xl p-6 lg:p-10">
      <header className="mb-10">
        <h1 className="font-display text-3xl font-bold tracking-tight text-text-primary">
          Settings
        </h1>
        <p className="mt-2 text-text-muted">Manage your preferences and account.</p>
      </header>

      <div className="space-y-8">

        {/* Profile Section */}
        <section>
          <h2 className="font-display text-xl font-semibold mb-4 text-text-primary flex items-center gap-2">
            <User size={20} className="text-accent" /> Profile
          </h2>
          <Card className="p-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Display Name</label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="Your name or nickname"
                  className="flex-1 rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-2.5 text-text-primary outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
                />
                <Button onClick={handleSaveProfile} disabled={!displayName.trim() || displayName === user?.displayName}>
                  Save
                </Button>
              </div>
              <p className="text-xs text-text-muted mt-1.5">This name appears in the sidebar and leaderboard.</p>
            </div>
            <div className="pt-2 border-t border-bg-tertiary">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-text-secondary">App Mode</p>
                  <p className="text-xs text-text-muted mt-0.5">{mode === 'local' ? 'Data stored in your browser (IndexedDB)' : 'Data synced via cloud backend'}</p>
                </div>
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${mode === 'local' ? 'bg-bg-tertiary text-text-muted' : 'bg-accent/10 text-accent'}`}>
                  {mode === 'local' ? 'Local' : 'Cloud'}
                </span>
              </div>
            </div>
          </Card>
        </section>

        {/* App Preferences */}
        <section>
          <h2 className="font-display text-xl font-semibold mb-4 text-text-primary flex items-center gap-2">
            <Palette size={20} className="text-accent" /> App Preferences
          </h2>
          <Card className="divide-y divide-bg-tertiary">
            <div className="flex items-center justify-between p-5">
              <div>
                <p className="font-medium text-text-primary">Daily Reminder</p>
                <p className="text-sm text-text-muted">Send browser notifications for daily practice</p>
              </div>
              <Toggle 
                checked={settings.notificationsEnabled} 
                onChange={(c) => setSettings({ ...settings, notificationsEnabled: c })} 
              />
            </div>
            {settings.notificationsEnabled && (
              <div className="flex items-center justify-between p-5">
                <div>
                  <p className="font-medium text-text-primary">Reminder Time</p>
                  <p className="text-sm text-text-muted">When should we remind you?</p>
                </div>
                <input 
                  type="time" 
                  value={settings.reminderTime}
                  onChange={(e) => setSettings({ ...settings, reminderTime: e.target.value })}
                  className="rounded-lg bg-bg-tertiary/50 border border-bg-tertiary px-3 py-2 text-sm text-text-primary outline-none focus:border-accent"
                />
              </div>
            )}
            <div className="flex items-center justify-between p-5">
              <div>
                <p className="font-medium text-text-primary">Voice Persona</p>
                <p className="text-sm text-text-muted">Default AI voice for roleplay</p>
              </div>
              <select 
                value={settings.defaultVoice}
                onChange={(e) => setSettings({ ...settings, defaultVoice: e.target.value })}
                className="rounded-lg bg-bg-tertiary/50 border border-bg-tertiary px-3 py-2 text-sm text-text-primary outline-none focus:border-accent"
              >
                <option value="Aoede">Aoede</option>
                <option value="Charon">Charon</option>
                <option value="Fenrir">Fenrir</option>
                <option value="Kore">Kore</option>
                <option value="Puck">Puck</option>
              </select>
            </div>
            <div className="p-5 flex justify-end">
              <Button onClick={handleSaveApp}>Save Preferences</Button>
            </div>
          </Card>
        </section>

        {/* AI Config (Local Mode Only) */}
        {mode === 'local' && (
          <section>
            <h2 className="font-display text-xl font-semibold mb-4 text-text-primary">AI Configuration (Local Mode)</h2>
            <Card className="space-y-5 p-5">
              <div className="rounded-xl border border-warning-light bg-warning-light/20 p-4 mb-4">
                <p className="text-sm text-warning-dark">
                  <strong>Note:</strong> Keys entered here are stored ONLY in your browser's Local Storage. 
                  They are never sent to our servers.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-text-secondary mb-3">Text & Generations (OpenAI Compatible)</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">API Key</label>
                    <input 
                      type="password" autoComplete="new-password"
                      value={aiConfig.apiKey}
                      onChange={e => setAiConfig({ ...aiConfig, apiKey: e.target.value })}
                      placeholder="sk-..."
                      className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-text-primary outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-1">Base URL</label>
                      <input 
                        type="text"
                        value={aiConfig.baseURL}
                        onChange={e => setAiConfig({ ...aiConfig, baseURL: e.target.value })}
                        placeholder="https://api.openai.com/v1"
                        className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-text-primary outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-1">Model Name</label>
                      <input 
                        type="text"
                        value={aiConfig.model}
                        onChange={e => setAiConfig({ ...aiConfig, model: e.target.value })}
                        placeholder="gpt-4o"
                        className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-text-primary outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-bg-tertiary">
                <h3 className="font-semibold text-text-secondary mb-3">Gemini Live (Voice Roleplay)</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Gemini API Key</label>
                    <input 
                      type="password" autoComplete="new-password"
                      value={aiConfig.geminiApiKey}
                      onChange={e => setAiConfig({ ...aiConfig, geminiApiKey: e.target.value })}
                      placeholder="AIzaSy..."
                      className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-text-primary outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Gemini Model</label>
                    <input 
                      type="text"
                      value={aiConfig.geminiLiveModel}
                      onChange={e => setAiConfig({ ...aiConfig, geminiLiveModel: e.target.value })}
                      placeholder="models/gemini-2.0-flash-live-001"
                      className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-text-primary outline-none focus:border-accent"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-bg-tertiary">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-text-secondary">Response Hint (Roleplay)</h3>
                    <p className="text-xs text-text-muted mt-0.5">Shows suggested responses during roleplay calls</p>
                  </div>
                  <Toggle
                    checked={aiConfig.hintEnabled}
                    onChange={c => setAiConfig({ ...aiConfig, hintEnabled: c })}
                  />
                </div>
                {aiConfig.hintEnabled && (
                  <div className="space-y-3 mt-3">
                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-1">Provider</label>
                      <select
                        value={aiConfig.hintProviderType}
                        onChange={e => setAiConfig({ ...aiConfig, hintProviderType: e.target.value as 'openai' | 'gemini' })}
                        className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-text-primary outline-none focus:border-accent"
                      >
                        <option value="openai">OpenAI Compatible (OpenRouter, etc.)</option>
                        <option value="gemini">Google Gemini</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-1">
                        {aiConfig.hintProviderType === 'gemini' ? 'Gemini API Key' : 'API Key'}
                      </label>
                      <input
                        type="password" autoComplete="new-password"
                        value={aiConfig.hintApiKey}
                        onChange={e => setAiConfig({ ...aiConfig, hintApiKey: e.target.value })}
                        placeholder={aiConfig.hintProviderType === 'gemini' ? 'AIzaSyâ€¦ (leave blank to reuse Gemini key above)' : 'sk-â€¦ (leave blank to reuse text provider key)'}
                        className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-text-primary outline-none focus:border-accent"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {aiConfig.hintProviderType === 'openai' && (
                        <div>
                          <label className="block text-sm font-medium text-text-secondary mb-1">Base URL</label>
                          <input
                            type="text"
                            value={aiConfig.hintBaseURL}
                            onChange={e => setAiConfig({ ...aiConfig, hintBaseURL: e.target.value })}
                            placeholder="https://openrouter.ai/api/v1"
                            className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-text-primary outline-none focus:border-accent"
                          />
                        </div>
                      )}
                      <div className={aiConfig.hintProviderType === 'openai' ? '' : 'col-span-2'}>
                        <label className="block text-sm font-medium text-text-secondary mb-1">Model</label>
                        <input
                          type="text"
                          value={aiConfig.hintModel}
                          onChange={e => setAiConfig({ ...aiConfig, hintModel: e.target.value })}
                          placeholder={aiConfig.hintProviderType === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'}
                          className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-text-primary outline-none focus:border-accent"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveAI}>Save API Keys</Button>
              </div>
            </Card>
          </section>
        )}

        {/* Danger Zone */}
        <section>
          <h2 className="font-display text-xl font-semibold mb-4 text-danger flex items-center gap-2">
            <LogOut size={20} /> Account
          </h2>
          <Card className="p-5 border-danger/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-text-primary">Sign Out / Reset App</p>
                <p className="text-sm text-text-muted mt-0.5">Clears all local settings, API keys, and session data. You will be taken back to onboarding.</p>
              </div>
              <Button 
                variant="secondary" 
                className="border-danger text-danger hover:bg-danger hover:text-white ml-4 shrink-0"
                onClick={handleSignOut}
              >
                Sign Out
              </Button>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}

