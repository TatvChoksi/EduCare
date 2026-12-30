import { useEffect, useState } from 'react';
import { Bot, CheckCircle2, Send } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function TutorDoubtsPage() {
  const [doubts, setDoubts] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [replyMap, setReplyMap] = useState({});

  function loadDoubts(status = filterStatus) {
    apiClient.get('/tutor/doubts', { params: status ? { status } : {} }).then((res) => setDoubts(res.data?.data || []));
  }

  useEffect(() => {
    loadDoubts();
  }, []);

  async function sendReply(id, status = 'answered') {
    const text = (replyMap[id] || '').trim();
    if (status === 'answered' && !text) {
      toast.error('Please write a reply before sending.');
      return;
    }
    try {
      await apiClient.post(`/tutor/doubts/${id}/reply`, { text, status });
      setReplyMap((m) => ({ ...m, [id]: '' }));
      loadDoubts();
      toast.success(`Doubt marked as ${status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update doubt');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Doubt Management Inbox</h1>
          <p className="text-sm text-[#A1A1B5]">Review AI drafts and send verified explanations to students.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['', 'new', 'pending', 'answered', 'resolved'].map((st) => (
            <button
              key={st || 'all'}
              onClick={() => {
                setFilterStatus(st);
                loadDoubts(st);
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                filterStatus === st ? 'bg-[#8B5CF6] text-white' : 'border border-white/10 bg-[#101426] text-[#A1A1B5]'
              }`}
            >
              {st || 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {doubts.map((d) => (
          <GlassCard key={d._id} hover={false} className="p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#38BDF8]">{d.studentId?.name} · {d.subjectId?.name}</span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold capitalize text-[#A1A1B5]">{d.status}</span>
            </div>
            <p className="font-semibold text-white">{d.question}</p>
            {d.AIResponse?.text && (
              <div className="rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 p-3 text-xs text-[#A1A1B5]">
                <div className="font-bold text-[#22D3EE] flex items-center gap-1"><Bot className="h-3.5 w-3.5" /> AI Suggestion</div>
                <p className="mt-1">{d.AIResponse.text}</p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <input
                value={replyMap[d._id] || ''}
                onChange={(e) => setReplyMap((m) => ({ ...m, [d._id]: e.target.value }))}
                placeholder="Write verified tutor explanation..."
                className="flex-1 min-w-[200px] rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2 text-sm text-white"
              />
              <button onClick={() => sendReply(d._id, 'answered')} className="inline-flex items-center gap-1 rounded-xl bg-[#8B5CF6] px-4 py-2 text-xs font-semibold text-white">
                <Send className="h-3.5 w-3.5" /> Reply
              </button>
              <button onClick={() => sendReply(d._id, 'resolved')} className="inline-flex items-center gap-1 rounded-xl bg-[#34D399] px-4 py-2 text-xs font-semibold text-[#090B18]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
              </button>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
