import { useEffect, useState } from 'react';
import { Bot, CheckCircle2, Copy, RefreshCw, Send, Sparkles, Star, UserCheck } from 'lucide-react';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

const SUGGESTED_PROMPTS = [
  'Explain the quadratic formula step-by-step',
  'When does a quadratic equation have no real roots?',
  'How do series and parallel circuits differ?'
];

export default function DoubtsPage() {
  const { user } = useSelector((state) => state.auth);
  const [doubts, setDoubts] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiStatus, setAiStatus] = useState(null);
  const [followUpMap, setFollowUpMap] = useState({});
  const [busyId, setBusyId] = useState('');

  function loadDoubts() {
    apiClient
      .get('/doubts/my-doubts')
      .then((res) => setDoubts(res.data?.data || []))
      .catch((err) => toast.error(err.response?.data?.message || 'Failed to load doubts'));
  }

  useEffect(() => {
    loadDoubts();
    apiClient.get('/ai/status').then((res) => setAiStatus(res.data?.data)).catch(() => {});
    const stdId = user?.profile?.standardId?._id || user?.profile?.standardId;
    if (stdId) {
      apiClient
        .get(`/subjects/${stdId}`)
        .then((res) => {
          const list = res.data?.data || [];
          setSubjects(list);
          if (list[0]) setSubjectId(list[0]._id);
        })
        .catch(() => toast.error('Could not load subjects for your standard'));
    }
  }, [user]);

  async function submitDoubt(e) {
    e.preventDefault();
    if (!subjectId) {
      toast.error('Please select a subject first.');
      return;
    }
    if (!question.trim()) {
      toast.error('Please enter your question before submitting.');
      return;
    }
    setLoading(true);
    try {
      await apiClient.post('/doubts', { subjectId, question: question.trim(), askAI: true });
      setQuestion('');
      loadDoubts();
      toast.success('EduCare AI generated a response!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to ask EduCare AI');
    } finally {
      setLoading(false);
    }
  }

  async function requestTutor(id) {
    try {
      await apiClient.post(`/doubts/${id}/request-tutor`);
      loadDoubts();
      toast.success('Sent to your Course Captain!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to notify Course Captain');
    }
  }

  async function regenerateAI(id) {
    setBusyId(id);
    try {
      await apiClient.post(`/doubts/${id}/regenerate`);
      loadDoubts();
      toast.success('AI response regenerated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to regenerate AI answer');
    } finally {
      setBusyId('');
    }
  }

  async function rateAI(id, rating) {
    try {
      await apiClient.post(`/doubts/${id}/reply`, { rating });
      loadDoubts();
      toast.success(`Rated AI answer ${rating}/5`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save rating');
    }
  }

  async function sendFollowUp(id) {
    const content = (followUpMap[id] || '').trim();
    if (!content) {
      toast.error('Please type a follow-up question.');
      return;
    }
    setBusyId(id);
    try {
      await apiClient.post(`/doubts/${id}/reply`, { content, askAI: true });
      setFollowUpMap((prev) => ({ ...prev, [id]: '' }));
      loadDoubts();
      toast.success('EduCare AI answered your follow-up!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send follow-up');
    } finally {
      setBusyId('');
    }
  }

  function copyText(text) {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  }

  return (
    <div className="space-y-6">
      {/* Futuristic AI Companion Header */}
      <GlassCard hover={false} className="relative overflow-hidden p-6 border-[#8B5CF6]/30">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-5">
            <motion.div
              animate={{ scale: [1, 1.07, 1] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] via-[#38BDF8] to-[#22D3EE] shadow-xl shadow-[#8B5CF6]/40"
            >
              <Bot className="h-8 w-8 text-white" />
            </motion.div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-white">EduCare AI Study Companion</h1>
                <span className="rounded-full bg-[#22D3EE]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#22D3EE]">
                  Context-Aware
                </span>
              </div>
              <p className="mt-1 text-sm text-[#A1A1B5]">
                Ask any academic doubt with follow-up chat, answer rating, regeneration, and Course Captain escalation.
              </p>
            </div>
          </div>

          {aiStatus && (
            <div
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                aiStatus.configured
                  ? 'border-[#34D399]/30 bg-[#34D399]/10 text-[#34D399]'
                  : 'border-[#FBBF24]/30 bg-[#FBBF24]/10 text-[#FBBF24]'
              }`}
            >
              {aiStatus.configured
                ? `● Live AI (${aiStatus.provider.toUpperCase()} · ${aiStatus.model})`
                : '● Local Study Mode (add AI_API_KEY in backend/.env)'}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setQuestion(p)}
              className="rounded-full border border-white/10 bg-[#090B18]/70 px-3 py-1.5 text-xs text-[#A1A1B5] hover:border-[#38BDF8]/50 hover:text-white transition"
            >
              <Sparkles className="mr-1 inline h-3 w-3 text-[#38BDF8]" />
              {p}
            </button>
          ))}
        </div>
      </GlassCard>

      <form onSubmit={submitDoubt} className="glass-card rounded-2xl p-5 space-y-3">
        <div className="grid gap-3 sm:grid-cols-4">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2.5 text-sm text-white"
          >
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask EduCare AI a subject question..."
            className="sm:col-span-3 rounded-xl border border-white/10 bg-[#090B18]/80 px-4 py-2.5 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Send className="h-4 w-4" /> {loading ? 'Generating...' : 'Ask EduCare AI'}
        </button>
      </form>

      <div className="space-y-4">
        {doubts.map((d) => (
          <GlassCard key={d._id} hover={false} className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#38BDF8]">{d.subjectId?.name}</span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-[#A1A1B5]">
                {d.status}
              </span>
            </div>
            <p className="font-semibold text-white">{d.question}</p>

            {d.AIResponse?.text && (
              <div className="rounded-xl border border-[#8B5CF6]/30 bg-gradient-to-br from-[#8B5CF6]/10 to-[#22D3EE]/5 p-4 text-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-bold text-[#22D3EE]">
                    <Bot className="h-4 w-4" /> EduCare AI (Unverified · {d.AIResponse.model || 'AI'})
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => regenerateAI(d._id)}
                      disabled={busyId === d._id}
                      className="inline-flex items-center gap-1 text-[#A1A1B5] hover:text-white disabled:opacity-50"
                      title="Regenerate answer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${busyId === d._id ? 'animate-spin' : ''}`} /> Regenerate
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(d.AIResponse.text)}
                      className="inline-flex items-center gap-1 text-[#A1A1B5] hover:text-white"
                      title="Copy answer"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                  </div>
                </div>

                <p className="whitespace-pre-line text-[#F8FAFC] leading-relaxed">{d.AIResponse.text}</p>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2.5">
                  <span className="text-[#71758C] mr-1">Rate AI answer:</span>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => rateAI(d._id, star)}
                      className={`${(d.AIResponse.rating || 0) >= star ? 'text-[#FBBF24]' : 'text-[#71758C] hover:text-[#FBBF24]'}`}
                    >
                      <Star className="h-3.5 w-3.5 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Follow-up conversation history */}
            {(d.followUps || []).length > 0 && (
              <div className="space-y-2 border-l-2 border-[#8B5CF6]/30 pl-4">
                {d.followUps.map((f, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl px-3.5 py-2.5 text-xs ${
                      f.role === 'ai'
                        ? 'bg-[#22D3EE]/10 text-[#F8FAFC]'
                        : f.role === 'tutor'
                          ? 'bg-[#34D399]/10 text-[#F8FAFC]'
                          : 'bg-[#090B18]/70 text-[#A1A1B5]'
                    }`}
                  >
                    <span className="font-bold uppercase tracking-wider text-[10px] text-[#38BDF8] mr-2">
                      {f.role === 'ai' ? 'EduCare AI' : f.role}
                    </span>
                    <span className="whitespace-pre-line">{f.content}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Follow-up input */}
            <div className="flex gap-2">
              <input
                value={followUpMap[d._id] || ''}
                onChange={(e) => setFollowUpMap((prev) => ({ ...prev, [d._id]: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && sendFollowUp(d._id)}
                placeholder="Ask a follow-up question to EduCare AI..."
                className="flex-1 rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => sendFollowUp(d._id)}
                disabled={busyId === d._id}
                className="rounded-xl border border-white/10 bg-[#171C32] px-3.5 py-2 text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8]/50 disabled:opacity-50"
              >
                Follow Up
              </button>
            </div>

            {d.tutorResponse?.text ? (
              <div className="rounded-xl border border-[#34D399]/30 bg-[#34D399]/10 p-4 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#34D399]">
                  <CheckCircle2 className="h-4 w-4" /> Verified Tutor Reply ({d.tutorId?.name})
                </div>
                <p className="mt-1.5 text-white">{d.tutorResponse.text}</p>
              </div>
            ) : (
              <button
                onClick={() => requestTutor(d._id)}
                disabled={d.tutorRequested}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#090B18]/70 px-3.5 py-2 text-xs font-semibold text-[#A1A1B5] hover:text-white"
              >
                <UserCheck className="h-3.5 w-3.5 text-[#38BDF8]" />
                {d.tutorRequested ? 'Course Captain Notified' : 'Ask Course Captain'}
              </button>
            )}
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
