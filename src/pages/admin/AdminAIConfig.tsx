import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function AdminAIConfig() {
  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10">
        <h1 className="font-display text-3xl font-bold tracking-tight mb-2">AI Configuration</h1>
        <p className="text-text-muted">Manage global API keys and standard generation prompts.</p>
      </header>

      <div className="grid gap-8">
        <Card className="p-8">
          <h2 className="text-xl font-bold font-display mb-4">Text Provider (OpenAI Compatible)</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Base URL</label>
              <input type="text" className="w-full bg-bg-primary rounded-lg border border-bg-tertiary px-3 py-2 text-sm" placeholder="https://api.openai.com/v1" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">API Key</label>
              <input type="password" className="w-full bg-bg-primary rounded-lg border border-bg-tertiary px-3 py-2 text-sm" placeholder="sk-..." />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Default Model Name</label>
              <input type="text" className="w-full bg-bg-primary rounded-lg border border-bg-tertiary px-3 py-2 text-sm" placeholder="gpt-4o" />
            </div>
            <Button className="mt-4">Update Text Provider</Button>
          </div>
        </Card>

        <Card className="p-8">
          <h2 className="text-xl font-bold font-display mb-4">Gemini Live (WebSocket Proxy)</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Google GenAI API Key</label>
              <input type="password" className="w-full bg-bg-primary rounded-lg border border-bg-tertiary px-3 py-2 text-sm" placeholder="..." />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Live Model Identifier</label>
              <input type="text" className="w-full bg-bg-primary rounded-lg border border-bg-tertiary px-3 py-2 text-sm" placeholder="models/gemini-2.0-flash-live-001" defaultValue="models/gemini-2.0-flash-live-001"/>
            </div>
            <Button className="mt-4">Update Voice Provider</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
