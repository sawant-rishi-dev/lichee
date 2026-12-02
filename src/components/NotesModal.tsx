import { useState } from 'react';
import { X, Plus, Trash2, StickyNote, Search } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';

export function NotesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { notes, addNote, updateNote, deleteNote } = useLicheeData();
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!open) return null;

  const filtered = notes.filter((n) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
  });

  const selectedNote = notes.find((n) => n.id === selectedId) ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;
    addNote(title, content);
    setTitle('');
    setContent('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={onClose}
    >
      <div
        className="lichee-card w-full max-w-2xl p-5 space-y-4 max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StickyNote className="w-4 h-4 text-[var(--accent-sage)]" />
            <div>
              <h2 className="text-base font-semibold">Notes</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Store quick thoughts, ideas, and references
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Close notes"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* New Note Form */}
        <form onSubmit={handleCreate} className="lichee-elevated p-3 space-y-2">
          <input
            type="text"
            placeholder="Note title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3 py-1.5 text-sm font-medium"
          />
          <textarea
            rows={3}
            placeholder="Write your note here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs resize-none"
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" variant="primary">
              <Plus className="w-3.5 h-3.5" />
              Save Note
            </Button>
          </div>
        </form>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search notes..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-3 py-1.5 text-xs"
          />
        </div>

        {/* Saved Notes List / Detail */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {selectedNote ? (
            <div className="lichee-elevated p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={selectedNote.title}
                  onChange={(e) => updateNote(selectedNote.id, { title: e.target.value })}
                  className="flex-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1 text-sm font-semibold"
                />
                <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}>
                  Back to list
                </Button>
              </div>
              <textarea
                rows={6}
                value={selectedNote.content}
                onChange={(e) => updateNote(selectedNote.id, { content: e.target.value })}
                className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs"
              />
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>
                  Updated {new Date(selectedNote.updated_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </span>
                <Button
                  size="sm"
                  variant="rose"
                  onClick={() => {
                    deleteNote(selectedNote.id);
                    setSelectedId(null);
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-6 text-xs text-[var(--text-muted)]">
              No notes yet. Add your first note above.
            </div>
          ) : (
            filtered.map((n) => (
              <div
                key={n.id}
                className="lichee-elevated p-3 flex items-start justify-between gap-3 hover:border-[var(--text-muted)]"
              >
                <button
                  onClick={() => setSelectedId(n.id)}
                  className="text-left flex-1 min-w-0 cursor-pointer"
                >
                  <div className="text-sm font-medium truncate">{n.title}</div>
                  {n.content && (
                    <div className="text-xs text-[var(--text-secondary)] line-clamp-2 mt-0.5">
                      {n.content}
                    </div>
                  )}
                  <div className="text-[10px] text-[var(--text-muted)] mt-1 tabular-nums">
                    {new Date(n.updated_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </div>
                </button>
                <button
                  onClick={() => deleteNote(n.id)}
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer shrink-0"
                  aria-label="Delete note"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
