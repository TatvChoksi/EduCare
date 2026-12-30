import { useEffect, useState } from 'react';
import { Bot, Flag, MessageSquare, ThumbsUp } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function CommunityPage() {
  const [posts, setPosts] = useState([]);
  const [standards, setStandards] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [standardId, setStandardId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [requestAI, setRequestAI] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    apiClient.get('/standards').then((res) => {
      const list = res.data?.data || [];
      setStandards(list);
      const std10 = list.find((s) => s.level === 10) || list[0];
      if (std10) setStandardId(std10._id);
    });
    loadPosts();
  }, []);

  useEffect(() => {
    if (!standardId) return;
    apiClient.get(`/subjects/${standardId}`).then((res) => {
      const list = res.data?.data || [];
      setSubjects(list);
      if (list[0]) setSubjectId(list[0]._id);
    }).catch(() => {});
  }, [standardId]);

  function loadPosts() {
    apiClient.get('/community/posts').then((res) => setPosts(res.data?.data || []));
  }

  async function createPost(e) {
    e.preventDefault();
    if (!standardId || !subjectId || !title.trim() || !content.trim()) {
      toast.error('Please fill in standard, subject, title, and description.');
      return;
    }
    try {
      await apiClient.post('/community/posts', { standardId, subjectId, title: title.trim(), content: content.trim(), requestAI });
      setTitle('');
      setContent('');
      loadPosts();
      toast.success('Question posted to EduCare Community!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create post');
    }
  }

  async function openPost(postId) {
    try {
      const res = await apiClient.get(`/community/posts/${postId}`);
      setSelectedPost(res.data?.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load post');
    }
  }

  async function submitComment(e) {
    e.preventDefault();
    if (!commentText.trim() || !selectedPost) {
      toast.error('Please write a reply first.');
      return;
    }
    try {
      await apiClient.post(`/community/posts/${selectedPost.post._id}/comments`, { content: commentText.trim() });
      setCommentText('');
      openPost(selectedPost.post._id);
      toast.success('Reply posted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post reply');
    }
  }

  async function likePost(id) {
    await apiClient.post(`/community/posts/${id}/like`);
    loadPosts();
  }

  async function reportPost(id) {
    await apiClient.post(`/community/posts/${id}/report`, { reason: 'Flagged by community member' });
    toast.info('Report submitted to moderators.');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">EduCare Community</h1>
        <p className="text-sm text-[#A1A1B5]">Collaborate with peers, tutors, and EduCare AI across subjects.</p>
      </div>

      <form onSubmit={createPost} className="glass-card rounded-2xl p-5 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <select value={standardId} onChange={(e) => setStandardId(e.target.value)} className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2 text-sm text-white">
            {standards.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2 text-sm text-white">
            {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        </div>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Question title..." className="w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white" />
        <textarea rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Describe your question..." className="w-full rounded-xl border border-white/10 bg-[#090B18]/80 p-3 text-sm text-white" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-[#A1A1B5]">
            <input type="checkbox" checked={requestAI} onChange={(e) => setRequestAI(e.target.checked)} />
            Request initial EduCare AI answer
          </label>
          <button type="submit" className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-5 py-2 text-sm font-semibold text-white">
            Post Question
          </button>
        </div>
      </form>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {posts.map((p) => (
            <GlassCard key={p._id} className="p-5">
              <div className="flex items-center justify-between text-xs text-[#71758C]">
                <span className="text-[#38BDF8] font-semibold">{p.standardId?.name} · {p.subjectId?.name}</span>
                <span>by {p.authorId?.name}</span>
              </div>
              <button onClick={() => openPost(p._id)} className="mt-2 text-left font-display text-base font-bold text-white hover:text-[#38BDF8] transition">
                {p.title}
              </button>
              <p className="mt-1 text-sm text-[#A1A1B5] line-clamp-2">{p.content}</p>
              <div className="mt-3 flex items-center gap-4 text-xs text-[#A1A1B5]">
                <button onClick={() => likePost(p._id)} className="flex items-center gap-1 hover:text-[#38BDF8]">
                  <ThumbsUp className="h-3.5 w-3.5" /> {p.likes?.length || 0}
                </button>
                <button onClick={() => openPost(p._id)} className="flex items-center gap-1 hover:text-[#38BDF8]">
                  <MessageSquare className="h-3.5 w-3.5" /> Discuss
                </button>
                <button onClick={() => reportPost(p._id)} className="flex items-center gap-1 hover:text-[#FB7185] ml-auto">
                  <Flag className="h-3.5 w-3.5" /> Report
                </button>
              </div>
            </GlassCard>
          ))}
        </div>

        <GlassCard hover={false} className="p-5">
          {selectedPost ? (
            <div className="space-y-4">
              <h3 className="font-display font-bold text-white">{selectedPost.post.title}</h3>
              <p className="text-sm text-[#A1A1B5]">{selectedPost.post.content}</p>
              <div className="space-y-2 border-t border-white/10 pt-3">
                {selectedPost.comments.map((c) => (
                  <div key={c._id} className={`rounded-xl p-3 text-xs ${c.isAI ? 'border border-[#22D3EE]/30 bg-[#22D3EE]/10' : 'bg-[#090B18]/70'}`}>
                    <div className="font-bold text-white flex items-center gap-1">
                      {c.isAI && <Bot className="h-3.5 w-3.5 text-[#22D3EE]" />}
                      {c.isAI ? 'EduCare AI (Unverified)' : c.authorId?.name}
                    </div>
                    <p className="mt-1 text-[#A1A1B5]">{c.content}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={submitComment} className="flex gap-2">
                <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a reply..." className="flex-1 rounded-xl border border-white/10 bg-[#090B18]/80 px-3 py-2 text-xs text-white" />
                <button type="submit" className="rounded-xl bg-[#8B5CF6] px-3 py-2 text-xs font-semibold text-white">Reply</button>
              </form>
            </div>
          ) : (
            <p className="text-sm text-[#71758C]">Select a discussion thread to view replies.</p>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
