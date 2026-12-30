import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Camera, ClipboardCheck, Clock, PlusCircle, ShieldCheck, Sliders, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function ExamsPage() {
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [history, setHistory] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [customTitle, setCustomTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [questionCount, setQuestionCount] = useState(5);
  const [duration, setDuration] = useState(20);
  const [negativeMarking, setNegativeMarking] = useState(false);
  const [isProctored, setIsProctored] = useState(false);
  const [error, setError] = useState('');

  function loadAll() {
    apiClient.get('/exams').then((res) => setExams(res.data?.data || []));
    apiClient.get('/exams/history').then((res) => setHistory(res.data?.data || []));
  }

  useEffect(() => {
    loadAll();
    const stdId = user?.profile?.standardId?._id || user?.profile?.standardId;
    if (stdId) {
      apiClient.get(`/subjects/${stdId}`).then((res) => {
        const list = res.data?.data || [];
        setSubjects(list);
        if (list[0]) setSubjectId(list[0]._id);
      });
    }
  }, [user]);

  async function buildCustomExam(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await apiClient.post('/exams/custom', {
        title: customTitle || 'Custom Practice Test',
        subjectId,
        questionCount: Number(questionCount),
        duration: Number(duration),
        negativeMarking,
        isProctored
      });
      toast.success('Custom exam generated!');
      navigate(`/exams/${res.data?.data?._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create custom test');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Online Examinations</h1>
          <p className="text-sm text-[#A1A1B5]">
            Focused assessments, subject mock exams, and customizable test series with optional camera proctoring.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/30 bg-[#34D399]/10 px-3 py-1 text-xs font-semibold text-[#34D399]">
          <ShieldCheck className="h-3.5 w-3.5" /> Distraction-Free Mode Ready
        </span>
      </div>

      {/* Custom Test Builder */}
      <form onSubmit={buildCustomExam} className="glass-card rounded-2xl p-6 space-y-4 border-[#8B5CF6]/25">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-white">
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-white">Custom Test Series Builder</h2>
            <p className="text-xs text-[#71758C]">Configure your own practice test from the verified question bank.</p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-[#FB7185]/30 bg-[#FB7185]/10 px-3.5 py-2.5 text-xs text-[#FB7185]">
            {error}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-4">
          <input
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Test title..."
            className="rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white placeholder-[#71758C] focus:border-[#8B5CF6] focus:outline-none"
          />
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
          >
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={50}
            value={questionCount}
            onChange={(e) => setQuestionCount(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
            title="Question count"
            placeholder="Questions"
          />
          <input
            type="number"
            min={5}
            max={180}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
            title="Duration (minutes)"
            placeholder="Minutes"
          />
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#A1A1B5]">
          <label className="flex cursor-pointer items-center gap-2 hover:text-white">
            <input
              type="checkbox"
              checked={negativeMarking}
              onChange={(e) => setNegativeMarking(e.target.checked)}
              className="accent-[#8B5CF6]"
            />
            Enable Negative Marking
          </label>
          <label className="flex cursor-pointer items-center gap-2 hover:text-white">
            <input
              type="checkbox"
              checked={isProctored}
              onChange={(e) => setIsProctored(e.target.checked)}
              className="accent-[#38BDF8]"
            />
            Camera Proctored Mode
          </label>
          <button
            type="submit"
            className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#8B5CF6]/20 hover:opacity-95 transition"
          >
            <PlusCircle className="h-4 w-4" /> Generate & Start Test
          </button>
        </div>
      </form>

      {/* Available Exams */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {exams.map((ex, idx) => (
          <GlassCard key={ex._id} delay={idx * 0.04} className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-semibold uppercase text-[#A78BFA]">
                  {ex.examType}
                </span>
                {ex.isProctored && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FBBF24]/15 px-2.5 py-0.5 text-[#FBBF24] font-semibold">
                    <Camera className="h-3.5 w-3.5" /> Proctored
                  </span>
                )}
              </div>
              <h3 className="mt-3 font-display text-base font-bold text-white">{ex.title}</h3>
              <p className="mt-1 text-xs text-[#A1A1B5]">
                {ex.subjectId?.name} · <span className="text-white font-semibold">{ex.totalMarks} marks</span>
              </p>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-[#71758C]">
                <Clock className="h-3.5 w-3.5 text-[#38BDF8]" /> {ex.duration} mins
              </div>
            </div>
            <Link
              to={`/exams/${ex._id}`}
              className="mt-5 flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#090B18]/80 py-2.5 text-xs font-semibold text-white hover:border-[#38BDF8]/50 hover:bg-[#171C32] transition"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" /> Open Examination
            </Link>
          </GlassCard>
        ))}
      </div>

      {/* Exam History */}
      <GlassCard hover={false} className="p-6">
        <h2 className="font-display text-base font-bold text-white">Recent Examination History</h2>
        <div className="mt-4 space-y-2.5">
          {history.length === 0 ? (
            <p className="text-sm text-[#71758C]">No completed exams yet. Attempt a quiz above to see your analytics.</p>
          ) : (
            history.map((h) => (
              <div
                key={h._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#090B18]/70 px-4 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#38BDF8]/15 text-[#38BDF8]">
                    <ClipboardCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-white">{h.examId?.title}</div>
                    <div className="text-xs text-[#71758C]">{new Date(h.createdAt).toLocaleString()}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display font-bold text-white">
                    {h.score} / {h.totalMarks} <span className="text-[#38BDF8]">({h.percentage}%)</span>
                  </div>
                  <div className="text-xs text-[#34D399]">{h.correctCount} correct</div>
                </div>
              </div>
            ))
          )}
        </div>
      </GlassCard>
    </div>
  );
}
