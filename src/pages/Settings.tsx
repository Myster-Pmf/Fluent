import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Toggle';
import { useAppStore } from '@/store/useAppStore';
import { dataService } from '@/lib/dataService';
import type { AppSettings } from '@/types';
import { toast } from 'sonner';
import { getAIConfig } from '@/lib/config';
import { LogOut, User, Palette, Key, Zap, Sparkles, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

const INPUT_CLS = 'w-full rounded-xl border border-bg-tertiary bg-bg-secondary px-4 py-3 text-sm text-text-primary outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all placeholder:text-text-muted';
const SELECT_CLS = 'rounded-xl border border-bg-tertiary bg-bg-secondary px-3 py-2.5 text-sm text-text-primary outline-none focus:border-accent transition-all';
const LABEL_CLS = 'block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5';

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-text-primary">{label}</p>
        {description && <p className="text-xs text-text-muted mt-0.5 leading-relaxed">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SectionCard({ icon: Icon, title, children }: { icon: React.ComponentType<{ size?: number; className?: string }>; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-base font-bold mb-3 text-text-primary flex items-center gap-2">
        <Icon size={17} className="text-accent" /> {title}
      </h2>
      <Card className="p-0 overflow-hidden divide-y divide-bg-tertiary">
        {children}
      </Card>
    </section>
  );
}

export function Settings() {
  const { mode, user, setUser } = useAppStore();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [aiConfig, setAiConfig] = useState({
    apiKey: '', baseURL: '', model: '',
    geminiApiKey: '', geminiLiveModel: '',
    hintEnabled: false, hintProviderType: 'openai' as 'openai' | 'gemini',
    hintApiKey: '', hintBaseURL: '', hintModel: '',
    transcriptEnabled: false,
    transcriptApiKey: '', transcriptBaseURL: 'https://api.groq.com/openai/v1', transcriptModel: 'whisper-large-v3-turbo',
  });
  const [displayName, setDisplayName] = useState(user?.displayName || '');

  useEffect(() => {
    dataService.getSettings().then(setSettings);
    if (mode === 'local') {
      const cfg = getAIConfig();
      setAiConfig(cfg);
    }
  }, [mode]);

  useEffect(() => { setDisplayName(user?.displayName || ''); }, [user]);

  const handleSaveApp = async () => {
    if (settings) {
      await dataService.saveSettings(settings);
      toast.success('Preferences saved');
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
    localStorage.setItem('fluent_transcript_enabled', String(aiConfig.transcriptEnabled));
    localStorage.setItem('fluent_transcript_api_key', aiConfig.transcriptApiKey);
    localStorage.setItem('fluent_transcript_base_url', aiConfig.transcriptBaseURL);
    localStorage.setItem('fluent_transcript_model', aiConfig.transcriptModel);
    toast.success('AI configuration saved');
  };

  const handleSignOut = () => {
    if (confirm('Sign out and reset app? All local data will be cleared.')) {
      localStorage.clear();
      indexedDB.deleteDatabase('fluent');
      window.location.href = '/';
    }
  };

  if (!settings) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 rounded-full border-4 border-accent/20 border-t-accent animate-spin" />
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
      <header className="mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">Settings</h1>
        <p className="mt-1 text-text-muted text-sm">Manage your preferences and account.</p>
      </header>

      <div className="space-y-6">

        {/* Profile */}
        <SectionCard icon={User} title="Profile">
          <div className="p-4 sm:p-5 space-y-4">
            <div>
              <label className={LABEL_CLS}>Display Name</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="Your name or nickname"
                  className={INPUT_CLS}
                />
                <Button
                  onClick={handleSaveProfile}
                  disabled={!displayName.trim() || displayName === user?.displayName}
                  size="sm"
                  className="shrink-0"
                >
                  Save
                </Button>
              </div>
              <p className="text-xs text-text-muted mt-1">Shown in the sidebar and leaderboard.</p>
            </div>
          </div>
          <div className="px-4 sm:px-5 py-3 bg-bg-secondary/50">
            <SettingRow label="App Mode" description={mode === 'local' ? 'Data stored locally in your browser (IndexedDB)' : 'Data synced via cloud backend'}>
              <span className={cn('text-xs font-bold px-3 py-1 rounded-full', mode === 'local' ? 'bg-bg-tertiary text-text-muted' : 'bg-accent/10 text-accent')}>
                {mode === 'local' ? 'Local' : 'Cloud'}
              </span>
            </SettingRow>
          </div>
        </SectionCard>

        {/* App Preferences */}
        <SectionCard icon={Palette} title="App Preferences">
          <div className="px-4 sm:px-5">
            <SettingRow label="Daily Reminder" description="Browser notifications for daily practice">
              <Toggle
                checked={settings.notificationsEnabled}
                onChange={c => setSettings({ ...settings, notificationsEnabled: c })}
              />
            </SettingRow>
          </div>
          {settings.notificationsEnabled && (
            <div className="px-4 sm:px-5">
              <SettingRow label="Reminder Time" description="When should we notify you?">
                <input
                  type="time"
                  value={settings.reminderTime}
                  onChange={e => setSettings({ ...settings, reminderTime: e.target.value })}
                  className={cn(SELECT_CLS, 'w-auto')}
                />
              </SettingRow>
            </div>
          )}
          <div className="px-4 sm:px-5">
            <SettingRow label="Voice Persona" description="Default AI voice for roleplay">
              <select
                value={settings.defaultVoice}
                onChange={e => setSettings({ ...settings, defaultVoice: e.target.value })}
                className={SELECT_CLS}
              >
                {['Aoede', 'Charon', 'Fenrir', 'Kore', 'Puck'].map(v => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </SettingRow>
          </div>
          <div className="px-4 sm:px-5 py-4 flex justify-end">
            <Button size="sm" onClick={handleSaveApp}>Save Preferences</Button>
          </div>
        </SectionCard>

        {/* AI Configuration — Local mode only */}
        {mode === 'local' && (
          <SectionCard icon={Key} title="AI Configuration">
            {/* Warning */}
            <div className="mx-4 sm:mx-5 mt-4 mb-2 rounded-xl border border-accent/20 bg-accent/5 p-3">
              <p className="text-xs text-text-secondary leading-relaxed">
                <Shield size={12} className="inline mr-1 text-accent" />
                Keys are stored <strong>only in your browser</strong> (localStorage). Never sent to our servers.
              </p>
            </div>

            {/* Text & Gen */}
            <div className="p-4 sm:p-5 space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-text-muted flex items-center gap-1.5">
                <Zap size={11} /> Text Generation (OpenAI Compatible)
              </p>
              <div>
                <label className={LABEL_CLS}>API Key</label>
                <input
                  type="password" autoComplete="new-password"
                  value={aiConfig.apiKey}
                  onChange={e => setAiConfig({ ...aiConfig, apiKey: e.target.value })}
                  placeholder="sk-..."
                  className={INPUT_CLS}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={LABEL_CLS}>Base URL</label>
                  <input
                    type="text"
                    value={aiConfig.baseURL}
                    onChange={e => setAiConfig({ ...aiConfig, baseURL: e.target.value })}
                    placeholder="https://openrouter.ai/api/v1"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Model Name</label>
                  <input
                    type="text"
                    value={aiConfig.model}
                    onChange={e => setAiConfig({ ...aiConfig, model: e.target.value })}
                    placeholder="gpt-4o-mini"
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </div>

            {/* Gemini Live */}
            <div className="p-4 sm:p-5 space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-text-muted flex items-center gap-1.5">
                <Zap size={11} /> Gemini Live (Voice Roleplay)
              </p>
              <div>
                <label className={LABEL_CLS}>Gemini API Key</label>
                <input
                  type="password" autoComplete="new-password"
                  value={aiConfig.geminiApiKey}
                  onChange={e => setAiConfig({ ...aiConfig, geminiApiKey: e.target.value })}
                  placeholder="AIzaSy..."
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Model Name</label>
                <input
                  type="text"
                  value={aiConfig.geminiLiveModel}
                  onChange={e => setAiConfig({ ...aiConfig, geminiLiveModel: e.target.value })}
                  placeholder="models/gemini-2.0-flash-live-001"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            {/* Response Hints */}
            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-text-muted flex items-center gap-1.5 mb-0.5">
                    <Sparkles size={11} /> Response Hints (Roleplay)
                  </p>
                  <p className="text-xs text-text-muted">Show AI-suggested responses during voice calls</p>
                </div>
                <Toggle
                  checked={aiConfig.hintEnabled}
                  onChange={c => {
                    setAiConfig({ ...aiConfig, hintEnabled: c });
                    setShowHintConfig(c);
                  }}
                />
              </div>

              {aiConfig.hintEnabled && (
                <div className="mt-3 space-y-3 pl-0">
                  <div>
                    <label className={LABEL_CLS}>Provider</label>
                    <select
                      value={aiConfig.hintProviderType}
                      onChange={e => setAiConfig({ ...aiConfig, hintProviderType: e.target.value as 'openai' | 'gemini' })}
                      className={cn(SELECT_CLS, 'w-full')}
                    >
                      <option value="openai">OpenAI Compatible (OpenRouter, etc.)</option>
                      <option value="gemini">Google Gemini</option>
                    </select>
                  </div>
                  <div>
                    <label className={LABEL_CLS}>{aiConfig.hintProviderType === 'gemini' ? 'Gemini API Key' : 'API Key'}</label>
                    <input
                      type="password" autoComplete="new-password"
                      value={aiConfig.hintApiKey}
                      onChange={e => setAiConfig({ ...aiConfig, hintApiKey: e.target.value })}
                      placeholder={aiConfig.hintProviderType === 'gemini' ? 'AIzaSy... (leave blank to reuse Gemini key)' : 'sk-... (leave blank to reuse text provider key)'}
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {aiConfig.hintProviderType === 'openai' && (
                      <div>
                        <label className={LABEL_CLS}>Base URL</label>
                        <input
                          type="text"
                          value={aiConfig.hintBaseURL}
                          onChange={e => setAiConfig({ ...aiConfig, hintBaseURL: e.target.value })}
                          placeholder="https://openrouter.ai/api/v1"
                          className={INPUT_CLS}
                        />
                      </div>
                    )}
                    <div className={aiConfig.hintProviderType === 'openai' ? '' : 'sm:col-span-2'}>
                      <label className={LABEL_CLS}>Model</label>
                      <input
                        type="text"
                        value={aiConfig.hintModel}
                        onChange={e => setAiConfig({ ...aiConfig, hintModel: e.target.value })}
                        placeholder={aiConfig.hintProviderType === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'}
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Transcript / Whisper */}
            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="flex-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-text-muted flex items-center gap-1.5 mb-0.5">
                    <Zap size={11} /> Podcast Transcription (Whisper Compatible)
                  </p>
                  <p className="text-xs text-text-muted">Show transcripts in the podcast player (e.g. Groq Whisper)</p>
                </div>
                <Toggle
                  checked={aiConfig.transcriptEnabled}
                  onChange={c => setAiConfig({ ...aiConfig, transcriptEnabled: c })}
                />
              </div>
              {aiConfig.transcriptEnabled && (
                <div className="mt-3 space-y-3">
                  <div>
                    <label className={LABEL_CLS}>API Key</label>
                    <input
                      type="password" autoComplete="new-password"
                      value={aiConfig.transcriptApiKey}
                      onChange={e => setAiConfig({ ...aiConfig, transcriptApiKey: e.target.value })}
                      placeholder="gsk_... (Groq) or sk-... (OpenAI)"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className={LABEL_CLS}>Base URL</label>
                      <input
                        type="text"
                        value={aiConfig.transcriptBaseURL}
                        onChange={e => setAiConfig({ ...aiConfig, transcriptBaseURL: e.target.value })}
                        placeholder="https://api.groq.com/openai/v1"
                        className={INPUT_CLS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLS}>Model</label>
                      <input
                        type="text"
                        value={aiConfig.transcriptModel}
                        onChange={e => setAiConfig({ ...aiConfig, transcriptModel: e.target.value })}
                        placeholder="whisper-large-v3-turbo"
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-4 sm:px-5 py-4 flex justify-end border-t border-bg-tertiary">
              <Button onClick={handleSaveAI}>Save AI Configuration</Button>
            </div>
          </SectionCard>
        )}

        {/* Account / Danger */}
        <SectionCard icon={LogOut} title="Account">
          <div className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm text-text-primary">Sign Out / Reset App</p>
                <p className="text-xs text-text-muted mt-0.5 leading-relaxed">Clears all local settings, API keys, and session data. You will be taken back to onboarding.</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="border-danger text-danger hover:bg-danger hover:text-white shrink-0"
                onClick={handleSignOut}
              >
                Sign Out
              </Button>
            </div>
          </div>
        </SectionCard>

      </div>
    </div>
  );
}
