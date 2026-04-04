import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Plus } from 'lucide-react';

export function AdminContent() {
  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Content Manager</h1>
          <p className="text-text-muted">Manage global passages, phrases, and scenarios pushed to all users.</p>
        </div>
        <Button className="flex items-center gap-2">
          <Plus size={16} /> New Asset
        </Button>
      </header>

      <div className="flex gap-4 mb-6">
        <button className="px-4 py-2 border-b-2 border-accent text-accent font-medium text-sm">Passages</button>
        <button className="px-4 py-2 border-b-2 border-transparent text-text-muted hover:text-text-primary text-sm flexitems-center">Phrases</button>
        <button className="px-4 py-2 border-b-2 border-transparent text-text-muted hover:text-text-primary text-sm">Scenarios</button>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 bg-bg-secondary w-full text-center text-sm text-text-muted">
          Connect to Turso backend database to list production content.
        </div>
      </Card>
    </div>
  );
}
