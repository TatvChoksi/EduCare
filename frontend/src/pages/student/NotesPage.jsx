import { useEffect, useState } from 'react';
import { Bookmark, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function NotesPage() {
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  function loadNotes(q = '') {
    apiClient.get('/notes', { params: q ? { search: q } : {} }).then((res) => setNotes(res.data?.data || []));
  }

  useEffect(() => {
    loadNotes();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await apiClient.post('/notes', { title, content });
    setTitle('');
    setContent('');
    loadNotes(search);
    toast.success('Private note saved');
  }

  async function toggleBookmark(note) {
    await apiClient.put(`/notes/${note._id}`, { isBookmarked: !note.isBookmarked });
    loadNotes(search);
  }

  async function handleDelete(id) {
    await apiClient.delete(`/notes/${id}`);
    setNotes((prev) => prev.filter((n) => n._id !== id));
    toast.success('Note deleted');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Private Study Notes</h1>
          <p className="text-sm text-[#A1A1B5]">Strictly private to your account — searchable and bookmarkable.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#101426] px-3.5 py-2">
          <Search className="h-4 w-4 text-[#71758C]" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              loadNotes(e.target.value);
            }}
            placeholder="Search notes..."
            className="bg-transparent text-sm text-white placeholder-[#71758C] focus:outline-none"
          />
        </div>
      </div>

      <form onSubmit={handleCreate} className="glass-card rounded-2xl p-5 space-y-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Note title..."
          className="w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white"
        />
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your private study note..."
          className="w-full rounded-xl border border-white/10 bg-[#090B18]/80 p-3 text-sm text-white"
        />
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" /> Save Note
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {notes.map((n) => (
          <GlassCard key={n._id} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display font-bold text-white">{n.title}</h3>
              <div className="flex gap-2">
                <button onClick={() => toggleBookmark(n)} className={n.isBookmarked ? 'text-[#FBBF24]' : 'text-[#71758C] hover:text-white'}>
                  <Bookmark className="h-4 w-4" />
                </button>
                <button onClick={() => handleDelete(n._id)} className="text-[#71758C] hover:text-[#FB7185]">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm text-[#A1A1B5]">{n.content}</p>
            <div className="mt-3 text-xs text-[#71758C]">
              {n.subjectId?.name || 'General'} · {new Date(n.updatedAt).toLocaleDateString()}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
