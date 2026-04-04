import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { HardDrive } from 'lucide-react';

export function AdminStorage() {
  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10">
        <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Storage Configuration</h1>
        <p className="text-text-muted">Manage your HuggingFace dataset file attachments and metadata.</p>
      </header>

      <div className="grid gap-6 mb-8 md:grid-cols-3">
        <Card className="p-6">
           <h3 className="text-sm font-semibold text-text-muted uppercase mb-1">Total Files</h3>
           <p className="text-3xl font-display font-bold">2,491</p>
        </Card>
        <Card className="p-6">
           <h3 className="text-sm font-semibold text-text-muted uppercase mb-1">Total Size</h3>
           <p className="text-3xl font-display font-bold text-accent">1.4 <span className="text-lg">GB</span></p>
        </Card>
        <Card className="p-6 border-warning border">
           <h3 className="text-sm font-semibold text-warning-dark uppercase mb-1">Connection</h3>
           <p className="text-xl font-display font-bold mt-2 text-warning-dark">HF API Connected</p>
        </Card>
      </div>

      <Card className="p-8">
        <h2 className="text-xl font-bold font-display mb-4">Hugging Face Connection</h2>
        <div className="space-y-4 max-w-2xl">
          <div>
            <label className="block text-sm font-medium mb-1">Dataset Repo ID</label>
            <input type="text" className="w-full bg-bg-primary rounded-lg border border-bg-tertiary px-3 py-2 text-sm" placeholder="org/dataset-name" defaultValue="fluent-app/audio-storage" />
            <p className="text-xs text-text-muted mt-1">Must be a private dataset.</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Access Token (Write)</label>
            <input type="password" className="w-full bg-bg-primary rounded-lg border border-bg-tertiary px-3 py-2 text-sm" placeholder="hf_..." />
          </div>
          <div className="flex gap-3 mt-6">
            <Button>Test Connection</Button>
            <Button variant="secondary">Save Token</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
