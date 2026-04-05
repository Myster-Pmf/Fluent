import { useState, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Plus, Trash2, Edit2, Save, X, BookOpen, MessageCircle } from 'lucide-react';
import { dataService } from '@/lib/dataService';
import { generateId } from '@/lib/utils';
import type { Passage, Phrase } from '@/types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Tab = 'passages' | 'phrases';

// ─── Passage Form ─────────────────────────────────────────────────────────────

interface PassageFormProps {
  initial?: Partial<Passage>;
  onSave: (p: Passage) => void;
  onCancel: () => void;
}

function PassageForm({ initial, onSave, onCancel }: PassageFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [difficulty, setDifficulty] = useState<Passage['difficulty']>(initial?.difficulty ?? 'intermediate');
  const [topic, setTopic] = useState(initial?.topic ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const passage: Passage = {
        id: initial?.id ?? generateId(),
        title: title.trim(),
        content: content.trim(),
        difficulty,
        topic: topic.trim() || undefined,
        wordCount: content.trim().split(/\s+/).length,
        keywords: [],
        isSystemDefault: true,
        isFeatured: false,
        doneCount: 0,
        isStarred: false,
        createdAt: initial?.createdAt ?? new Date(),
      };
      const saved = await dataService.savePassage(passage);
      onSave(saved);
      toast.success(initial?.id ? 'Passage updated' : 'Passage created');
    } catch {
      toast.error('Failed to save passage');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border border-accent/30 rounded-2xl p-5 bg-accent/5 space-y-4">
      <h3 className="font-semibold text-text-primary">{initial?.id ? 'Edit Passage' : 'New Passage'}</h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-xs font-medium text-text-muted mb-1 uppercase tracking-wide">Title</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Passage title..."
            className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent" />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-muted mb-1 uppercase tracking-wide">Difficulty</label>
          <select value={difficulty} onChange={e => setDifficulty(e.target.value as Passage['difficulty'])}
            className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent">
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-text-muted mb-1 uppercase tracking-wide">Topic (optional)</label>
          <input value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. Travel, Business..."
            className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent" />
        </div>
        <div className="col-span-2">
          <label className="block text-xs font-medium text-text-muted mb-1 uppercase tracking-wide">Content</label>
          <textarea value={content} onChange={e => setContent(e.target.value)} rows={5} placeholder="Paste or type the passage text here..."
            className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-3 text-sm text-text-primary outline-none focus:border-accent resize-none leading-relaxed" />
          <p className="text-xs text-text-muted mt-1">{content.trim().split(/\s+/).filter(Boolean).length} words</p>
        </div>
      </div>
      <div className="flex gap-3 justify-end">
        <Button variant="ghost" onClick={onCancel}><X size={16} className="mr-1" />Cancel</Button>
        <Button onClick={handleSave} isLoading={saving} disabled={!title.trim() || !content.trim()}>
          <Save size={16} className="mr-1" />Save Passage
        </Button>
      </div>
    </div>
  );
}

// ─── Phrase Form ──────────────────────────────────────────────────────────────

interface PhraseFormProps {
  initial?: Partial<Phrase>;
  onSave: (p: Phrase) => void;
  onCancel: () => void;
}

function PhraseForm({ initial, onSave, onCancel }: PhraseFormProps) {
  const [phrase, setPhrase] = useState(initial?.phrase ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'General');
  const [usage, setUsage] = useState(initial?.usage ?? '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!phrase.trim()) return;
    setSaving(true);
    try {
      const item: Phrase = {
        id: initial?.id ?? generateId(),
        phrase: phrase.trim(),
        category: category.trim() || 'General',
        usage: usage.trim() || undefined,
        isStarred: false,
        isSystemDefault: true,
        createdAt: initial?.createdAt ?? new Date(),
      };
      const saved = await dataService.savePhrase(item);
      onSave(saved);
      toast.success(initial?.id ? 'Phrase updated' : 'Phrase added');
    } catch {
      toast.error('Failed to save phrase');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border border-accent/30 rounded-2xl p-5 bg-accent/5 space-y-4">
      <h3 className="font-semibold text-text-primary">{initial?.id ? 'Edit Phrase' : 'New Phrase'}</h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-xs font-medium text-text-muted mb-1 uppercase tracking-wide">Phrase</label>
          <input value={phrase} onChange={e => setPhrase(e.target.value)} placeholder="e.g. I'd like to..."
            className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent" />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-muted mb-1 uppercase tracking-wide">Category</label>
          <input value={category} onChange={e => setCategory(e.target.value)} placeholder="e.g. Polite Requests..."
            className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent" />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-muted mb-1 uppercase tracking-wide">Example usage (optional)</label>
          <input value={usage} onChange={e => setUsage(e.target.value)} placeholder="e.g. In a meeting..."
            className="w-full rounded-xl border border-bg-tertiary bg-bg-primary px-4 py-2.5 text-sm text-text-primary outline-none focus:border-accent" />
        </div>
      </div>
      <div className="flex gap-3 justify-end">
        <Button variant="ghost" onClick={onCancel}><X size={16} className="mr-1" />Cancel</Button>
        <Button onClick={handleSave} isLoading={saving} disabled={!phrase.trim()}>
          <Save size={16} className="mr-1" />Save Phrase
        </Button>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function AdminContent() {
  const [activeTab, setActiveTab] = useState<Tab>('passages');
  const [passages, setPassages] = useState<Passage[]>([]);
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPassageForm, setShowPassageForm] = useState(false);
  const [showPhraseForm, setShowPhraseForm] = useState(false);
  const [editingPassage, setEditingPassage] = useState<Passage | null>(null);
  const [editingPhrase, setEditingPhrase] = useState<Phrase | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [p, ph] = await Promise.all([
        dataService.getPassages(),
        dataService.getPhrases(),
      ]);
      setPassages(p);
      setPhrases(ph);
    } catch {
      toast.error('Failed to load content');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDeletePassage = async (id: string) => {
    if (!confirm('Delete this passage? This cannot be undone.')) return;
    try {
      await dataService.deletePassage(id);
      setPassages(prev => prev.filter(p => p.id !== id));
      toast.success('Passage deleted');
    } catch {
      toast.error('Failed to delete passage');
    }
  };

  const handleDeletePhrase = async (id: string) => {
    if (!confirm('Delete this phrase?')) return;
    try {
      await dataService.deletePhrase(id);
      setPhrases(prev => prev.filter(p => p.id !== id));
      toast.success('Phrase deleted');
    } catch {
      toast.error('Failed to delete phrase');
    }
  };

  const TABS: { id: Tab; label: string; icon: typeof BookOpen; count: number }[] = [
    { id: 'passages', label: 'Passages', icon: BookOpen, count: passages.length },
    { id: 'phrases', label: 'Phrases', icon: MessageCircle, count: phrases.length },
  ];

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight mb-1">Content Manager</h1>
          <p className="text-text-muted text-sm">Manage global passages and phrases distributed to all users.</p>
        </div>
        <Button
          onClick={() => {
            if (activeTab === 'passages') { setEditingPassage(null); setShowPassageForm(true); }
            else { setEditingPhrase(null); setShowPhraseForm(true); }
          }}
          className="flex items-center gap-2"
        >
          <Plus size={16} /> Add {activeTab === 'passages' ? 'Passage' : 'Phrase'}
        </Button>
      </header>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-bg-secondary rounded-xl p-1 w-fit border border-bg-tertiary">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              activeTab === tab.id
                ? 'bg-bg-primary text-text-primary shadow-sm border border-bg-tertiary'
                : 'text-text-muted hover:text-text-primary'
            )}
          >
            <tab.icon size={15} />
            {tab.label}
            <span className={cn('text-xs px-1.5 py-0.5 rounded-full font-semibold', activeTab === tab.id ? 'bg-accent/10 text-accent' : 'bg-bg-tertiary text-text-muted')}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {/* Passage Form */}
        {activeTab === 'passages' && showPassageForm && (
          <PassageForm
            initial={editingPassage ?? undefined}
            onSave={(saved) => {
              setPassages(prev => editingPassage
                ? prev.map(p => p.id === saved.id ? saved : p)
                : [saved, ...prev]
              );
              setShowPassageForm(false);
              setEditingPassage(null);
            }}
            onCancel={() => { setShowPassageForm(false); setEditingPassage(null); }}
          />
        )}

        {/* Phrase Form */}
        {activeTab === 'phrases' && showPhraseForm && (
          <PhraseForm
            initial={editingPhrase ?? undefined}
            onSave={(saved) => {
              setPhrases(prev => editingPhrase
                ? prev.map(p => p.id === saved.id ? saved : p)
                : [saved, ...prev]
              );
              setShowPhraseForm(false);
              setEditingPhrase(null);
            }}
            onCancel={() => { setShowPhraseForm(false); setEditingPhrase(null); }}
          />
        )}

        {/* Passages List */}
        {activeTab === 'passages' && (
          isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-20 bg-bg-secondary rounded-2xl animate-pulse" />)}
            </div>
          ) : passages.length === 0 ? (
            <Card className="p-10 text-center">
              <BookOpen className="mx-auto mb-3 text-text-muted" size={32} />
              <p className="font-medium text-text-secondary">No passages yet</p>
              <p className="text-sm text-text-muted mt-1">Add the first passage for your users to practice with.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {passages.map(p => (
                <Card key={p.id} className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-text-primary truncate">{p.title}</p>
                        <Badge variant={p.difficulty as any}>{p.difficulty}</Badge>
                        {p.topic && <span className="text-xs text-text-muted">{p.topic}</span>}
                      </div>
                      <p className="text-sm text-text-muted line-clamp-2">{p.content}</p>
                      <p className="text-xs text-text-muted mt-1">{p.wordCount} words</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => { setEditingPassage(p); setShowPassageForm(true); }}
                        className="p-2 rounded-lg text-text-muted hover:text-accent hover:bg-accent/10 transition-colors">
                        <Edit2 size={15} />
                      </button>
                      <button onClick={() => handleDeletePassage(p.id)}
                        className="p-2 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )
        )}

        {/* Phrases List */}
        {activeTab === 'phrases' && (
          isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-16 bg-bg-secondary rounded-2xl animate-pulse" />)}
            </div>
          ) : phrases.length === 0 ? (
            <Card className="p-10 text-center">
              <MessageCircle className="mx-auto mb-3 text-text-muted" size={32} />
              <p className="font-medium text-text-secondary">No phrases yet</p>
              <p className="text-sm text-text-muted mt-1">Add phrases for users to study and practice.</p>
            </Card>
          ) : (
            <div className="space-y-2">
              {phrases.map(p => (
                <Card key={p.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-text-primary">{p.phrase}</p>
                        <span className="text-xs bg-bg-tertiary text-text-muted px-2 py-0.5 rounded-full shrink-0">{p.category}</span>
                      </div>
                      {p.usage && <p className="text-xs text-text-muted mt-0.5">{p.usage}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button onClick={() => { setEditingPhrase(p); setShowPhraseForm(true); }}
                        className="p-2 rounded-lg text-text-muted hover:text-accent hover:bg-accent/10 transition-colors">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => handleDeletePhrase(p.id)}
                        className="p-2 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
