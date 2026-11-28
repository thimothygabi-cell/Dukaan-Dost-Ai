import { useMemo, useState } from 'react';
import { NotebookPen, Plus, Search, Trash2, Pencil, Mic, Play } from 'lucide-react';
import { Card, Modal, EmptyState } from '../components/ui';
import { MicButton } from '../components/MicButton';
import type { Store } from '../hooks/useStore';
import { useVoice } from '../hooks/useVoice';

const time = (t: number) => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function Scratchpad({ store }: { store: Store }) {
  const { voice } = store;
  const voiceHook = useVoice();
  const [query, setQuery] = useState('');
  const [editor, setEditor] = useState<{ id?: string; title: string; content: string } | null>(null);
  const [recording, setRecording] = useState(false);

  const filtered = useMemo(() => {
    if (!query.trim()) return store.notes;
    const s = query.toLowerCase();
    return store.notes.filter((n) => n.title.toLowerCase().includes(s) || n.content.toLowerCase().includes(s));
  }, [query, store.notes]);

  const save = () => {
    if (!editor) return;
    if (editor.id) store.updateNote(editor.id, editor.title || 'Untitled', editor.content);
    else store.addNote(editor.title || 'Untitled', editor.content, false);
    setEditor(null);
  };

  const startVoiceNote = () => {
    setRecording(true);
    voiceHook.start(voice.lockedLang, (txt) => {
      store.addNote('Voice note', txt, true);
      setRecording(false);
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28">
      <p className="text-xs uppercase tracking-wider text-ink-muted">Shop Notebook · {store.notes.length} notes</p>
      <h2 className="font-serif text-3xl font-semibold mt-1">Scratchpad</h2>

      <div className="flex gap-2 mt-4">
        <button onClick={startVoiceNote} className="flex-1 py-3 rounded-xl bg-white border border-ink/[0.06] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-lavender/40 transition">
          <Mic size={16} /> Voice Note
        </button>
        <button onClick={() => setEditor({ title: '', content: '' })} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple to-purple-deep text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-pop">
          <Plus size={16} /> New Note
        </button>
      </div>

      {recording && (
        <Card className="mt-4 p-4 flex items-center gap-3 fade-up">
          <MicButton active={voiceHook.listening} onClick={() => { voiceHook.stop(); setRecording(false); }} />
          <div className="flex-1">
            <p className="text-sm font-semibold">Recording voice note…</p>
            <p className="text-xs text-ink-muted">{voiceHook.transcript || 'Speak now — it will be saved as a note.'}</p>
          </div>
        </Card>
      )}

      {store.notes.length > 0 && (
        <div className="relative mt-4">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notes…"
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
        </div>
      )}

      <div className="mt-5 space-y-2">
        {filtered.length === 0 && store.notes.length === 0 ? (
          <EmptyState
            icon={<NotebookPen size={28} />}
            title="Keep quick shop notes here"
            subtitle="Jot down supplier orders, stock reminders, or dictate quick voice memos anytime."
            action={<button onClick={() => setEditor({ title: '', content: '' })} className="px-5 py-3 rounded-xl bg-gradient-to-r from-purple to-purple-deep text-white font-semibold text-sm">+ Write First Note</button>}
          />
        ) : (
          filtered.map((n) => (
            <Card key={n.id} className="p-4 fade-up">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-sm truncate">{n.title}</h3>
                    {n.voice && <span className="text-[10px] bg-lavender text-purple-deep px-1.5 py-0.5 rounded-full flex items-center gap-1"><Mic size={9} /> voice</span>}
                  </div>
                  <p className="text-sm text-ink-soft mt-1 line-clamp-3 whitespace-pre-wrap">{n.content}</p>
                  <p className="text-[10px] text-ink-muted mt-2">{time(n.updatedAt)}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setEditor({ id: n.id, title: n.title, content: n.content })} className="h-8 w-8 grid place-items-center rounded-lg text-ink-muted hover:bg-lavender hover:text-purple-deep"><Pencil size={14} /></button>
                  <button onClick={() => store.deleteNote(n.id)} className="h-8 w-8 grid place-items-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-500"><Trash2 size={14} /></button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal open={!!editor} onClose={() => setEditor(null)} title={editor?.id ? 'Edit Note' : 'New Note'}>
        {editor && (
          <div className="space-y-3">
            <input value={editor.title} onChange={(e) => setEditor({ ...editor, title: e.target.value })} placeholder="Note title"
              className="w-full px-4 py-3 rounded-xl bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
            <textarea value={editor.content} onChange={(e) => setEditor({ ...editor, content: e.target.value })} placeholder="Write your note…" rows={6}
              className="w-full px-4 py-3 rounded-xl bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm resize-none" />
            <button onClick={save} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple to-purple-deep text-white font-semibold">Save Note</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
