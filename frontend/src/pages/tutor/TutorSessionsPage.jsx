import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Plus, Trash2, Video } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function TutorSessionsPage() {
  const [sessions, setSessions] = useState([]);
  const [standards, setStandards] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [standardId, setStandardId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [submitting, setSubmitting] = useState(false);

  function loadSessions() {
    apiClient
      .get('/tutor/sessions')
      .then((res) => setSessions(res.data?.data || []))
      .catch(() => toast.error('Could not load live sessions'));
  }

  useEffect(() => {
    loadSessions();
    apiClient.get('/standards').then((res) => {
      const list = res.data?.data || [];
      setStandards(list);
      const std10 = list.find((s) => s.level === 10) || list[0];
      if (std10) setStandardId(std10._id);
    });
  }, []);

  useEffect(() => {
    if (!standardId) return;
    apiClient
      .get(`/subjects/${standardId}`)
      .then((res) => {
        const list = res.data?.data || [];
        setSubjects(list);
        setSubjectId(list[0]?._id || '');
      })
      .catch(() => setSubjects([]));
  }, [standardId]);

  async function createSession(e) {
    e.preventDefault();
    if (!standardId || !subjectId) {
      toast.error('Please select a standard and subject.');
      return;
    }
    if (!title.trim()) {
      toast.error('Please enter a session title.');
      return;
    }
    if (!scheduledAt) {
      toast.error('Please pick a date and time.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/tutor/sessions', {
        standardId,
        subjectId,
        title: title.trim(),
        scheduledAt: new Date(scheduledAt).toISOString(),
        durationMinutes: Number(durationMinutes) || 60
      });
      setTitle('');
      setScheduledAt('');
      loadSessions();
      toast.success('Live session scheduled & students notified!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule session');
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(id, status) {
    try {
      await apiClient.put(`/tutor/sessions/${id}`, { status });
      loadSessions();
      toast.success(`Session marked as ${status}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update session');
    }
  }

  async function cancelSession(id) {
    try {
      await apiClient.delete(`/tutor/sessions/${id}`);
      loadSessions();
      toast.success('Session cancelled');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel session');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Live Lecture Scheduler</h1>
        <p className="text-sm text-[#A1A1B5]">Schedule WebRTC classes, notify assigned students, and manage room status.</p>
      </div>

      <form onSubmit={createSession} className="glass-card grid gap-3 rounded-2xl p-5 sm:grid-cols-6">
        <select
          value={standardId}
          onChange={(e) => setStandardId(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2 text-sm text-white"
        >
          {standards.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2 text-sm text-white"
        >
          {subjects.length === 0 ? (
            <option value="">No subjects</option>
          ) : (
            subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))
          )}
        </select>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Session title..."
          className="rounded-xl border border-white/10 bg-[#090B18]/80 px-3 py-2 text-sm text-white"
        />
        <input
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#090B18]/80 px-3 py-2 text-sm text-white"
        />
        <input
          type="number"
          min={15}
          max={300}
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(e.target.value)}
          title="Duration in minutes"
          placeholder="Mins"
          className="rounded-xl border border-white/10 bg-[#090B18]/80 px-3 py-2 text-sm text-white"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Plus className="h-4 w-4" /> {submitting ? 'Saving...' : 'Schedule'}
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sessions.length === 0 ? (
          <GlassCard hover={false} className="col-span-full p-8 text-center text-sm text-[#71758C]">
            No live sessions scheduled yet. Use the form above to schedule one.
          </GlassCard>
        ) : (
          sessions.map((s) => (
            <GlassCard key={s._id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#38BDF8]">
                    {s.standardId?.name} · {s.subjectId?.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                      s.status === 'live'
                        ? 'bg-[#34D399]/15 text-[#34D399]'
                        : s.status === 'cancelled'
                          ? 'bg-[#FB7185]/15 text-[#FB7185]'
                          : 'bg-white/10 text-[#A1A1B5]'
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
                <h3 className="mt-2 font-display font-bold text-white">{s.title}</h3>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-[#A1A1B5]">
                  <Calendar className="h-3.5 w-3.5" /> {new Date(s.scheduledAt).toLocaleString()} ({s.durationMinutes} min)
                </div>
                <div className="mt-2 text-xs text-[#71758C]">
                  Room: <span className="font-mono text-[#34D399]">{s.roomCode}</span>
                </div>
              </div>

              {s.status !== 'cancelled' && (
                <div className="flex flex-wrap gap-2 border-t border-white/10 pt-3">
                  <Link
                    to={`/live?room=${s.roomCode}`}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Video className="h-3.5 w-3.5" /> Join Room
                  </Link>
                  {s.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(s._id, 'completed')}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#34D399]/30 bg-[#34D399]/10 px-2.5 py-1.5 text-xs font-semibold text-[#34D399]"
                      title="Mark completed"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => cancelSession(s._id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#FB7185]/30 bg-[#FB7185]/10 px-2.5 py-1.5 text-xs font-semibold text-[#FB7185]"
                    title="Cancel session"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
}
