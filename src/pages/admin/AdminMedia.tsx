import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Plus, Activity, Headphones } from 'lucide-react';

export function AdminMedia() {
  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight mb-2">Media Library</h1>
          <p className="text-text-muted">Manage global podcast chunks and raw audio files.</p>
        </div>
        <Button className="flex items-center gap-2">
          <Plus size={16} /> Upload Podcast
        </Button>
      </header>

      <div className="flex gap-4 mb-6">
        <button className="px-4 py-2 border-b-2 border-accent text-accent font-medium text-sm">Podcasts (Global)</button>
        <button className="px-4 py-2 border-b-2 border-transparent text-text-muted hover:text-text-primary text-sm">User Uploads</button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-bg-tertiary flex items-center justify-center text-text-secondary">
                <Headphones size={24} />
              </div>
              <div>
                <h3 className="font-bold font-display text-lg">BBC Global News</h3>
                <p className="text-xs text-text-muted">12 Chunks • 2.4 hrs total</p>
              </div>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
             <Button variant="secondary" className="h-8 text-xs py-0 px-3">Edit Chunks</Button>
             <Button variant="ghost" className="h-8 text-xs py-0 px-3 text-danger hover:bg-danger/10">Delete</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
