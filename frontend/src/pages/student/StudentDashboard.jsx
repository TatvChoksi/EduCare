import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Award, BookOpen, Calendar, Clock, Flame, MessageSquare, Sparkles, Swords, Target, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';
import { ProgressRing } from '../../components/ui/ProgressRing';

export default function StudentDashboard() {
  const { user } = useSelector((state) => state.auth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/students/dashboard')
      .then((res) => setData(res.data?.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl bg-[#171C32]" />
        <div className="grid gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#171C32]" />)}
        </div>
      </div>
    );
  }

  const profile = data?.profile;
  const stats = profile?.studyStats || {};
  const studyHours = Math.round((stats.totalStudyMinutes || 0) / 60);
  const firstGoal = data?.goals?.[0];
  const dailyPct = firstGoal ? Math.min(100, Math.round((firstGoal.currentValue / firstGoal.targetValue) * 100)) : 65;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <GlassCard hover={false} className="relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#8B5CF6]/20 blur-3xl" />
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/15 px-3 py-1 text-xs font-semibold text-[#A78BFA]">
                {profile?.standardId?.name || 'Enrolled Student'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-3 py-1 text-xs font-semibold text-[#FBBF24]">
                <Flame className="h-3.5 w-3.5" /> {profile?.currentStreak || 0} Day Streak
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Hey, {user?.name} 👋
            </h1>
            <p className="text-sm text-[#A1A1B5]">Ready to make today count? Keep your momentum going.</p>
          </div>

          <div className="flex items-center gap-5">
            <ProgressRing percentage={dailyPct} size={86} strokeWidth={7} label="Daily" />
            <div className="flex flex-col gap-2">
              <Link
                to="/student/courses"
                className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2.5 text-center text-xs font-semibold text-white shadow-lg shadow-[#8B5CF6]/25"
              >
                Continue Learning
              </Link>
              <Link
                to="/student/doubts"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#090B18]/70 px-4 py-2 text-xs font-semibold text-white hover:bg-[#171C32]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#22D3EE]" /> Ask EduCare AI
              </Link>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard delay={0.05} className="p-5 border-l-4 border-l-[#8B5CF6]">
          <div className="flex items-center justify-between text-[#A1A1B5]">
            <span className="text-xs font-semibold uppercase tracking-wider">Study Hours</span>
            <Clock className="h-5 w-5 text-[#8B5CF6]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={studyHours} suffix="h" />
          </div>
        </GlassCard>

        <GlassCard delay={0.1} className="p-5 border-l-4 border-l-[#38BDF8]">
          <div className="flex items-center justify-between text-[#A1A1B5]">
            <span className="text-xs font-semibold uppercase tracking-wider">Completed Lectures</span>
            <BookOpen className="h-5 w-5 text-[#38BDF8]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={stats.completedLectures || 0} />
          </div>
        </GlassCard>

        <GlassCard delay={0.15} className="p-5 border-l-4 border-l-[#34D399]">
          <div className="flex items-center justify-between text-[#A1A1B5]">
            <span className="text-xs font-semibold uppercase tracking-wider">Total XP</span>
            <Award className="h-5 w-5 text-[#34D399]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={profile?.totalXP || 0} suffix=" XP" />
          </div>
        </GlassCard>

        <GlassCard delay={0.2} className="p-5 border-l-4 border-l-[#FBBF24]">
          <div className="flex items-center justify-between text-[#A1A1B5]">
            <span className="text-xs font-semibold uppercase tracking-wider">Avg Test Score</span>
            <TrendingUp className="h-5 w-5 text-[#FBBF24]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={stats.averageTestScore || 0} suffix="%" />
          </div>
        </GlassCard>
      </div>

      {/* Analytics + Course Captain + Daily Challenge */}
      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard hover={false} className="lg:col-span-2 p-6">
          <h2 className="font-display text-base font-bold text-white">Study Analytics (Minutes)</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.activities || []}>
                <defs>
                  <linearGradient id="studyArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#A1A1B5' }} stroke="rgba(255,255,255,0.1)" />
                <YAxis tick={{ fontSize: 11, fill: '#A1A1B5' }} stroke="rgba(255,255,255,0.1)" />
                <Tooltip contentStyle={{ backgroundColor: '#101426', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#F8FAFC' }} />
                <Area type="monotone" dataKey="minutesSpent" stroke="#38BDF8" fill="url(#studyArea)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <div className="space-y-6">
          {/* Course Captain Card */}
          <GlassCard className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">Course Captain</span>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#34D399]">
                <span className="h-2 w-2 rounded-full bg-[#34D399] animate-pulse" /> Mentor
              </span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] font-bold text-white">
                {profile?.assignedTutorId?.name?.[0] || 'C'}
              </div>
              <div>
                <div className="font-semibold text-white">{profile?.assignedTutorId?.name || 'Pending Assignment'}</div>
                <div className="text-xs text-[#71758C]">{profile?.assignedTutorId?.email || 'Assigned by Admin'}</div>
              </div>
            </div>
            <Link
              to="/student/chat"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#090B18]/80 py-2 text-xs font-semibold text-white hover:border-[#38BDF8]/50 transition"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#38BDF8]" /> Message Captain
            </Link>
          </GlassCard>

          {/* Daily Challenge Card */}
          <GlassCard className="relative overflow-hidden p-5 border-[#8B5CF6]/30">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#FBBF24]">
                <Swords className="h-3.5 w-3.5" /> Daily Challenge
              </span>
              <span className="rounded-full bg-[#8B5CF6]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#A78BFA]">+100 XP</span>
            </div>
            <h3 className="mt-2 font-display text-base font-bold text-white">Beat the AI Challenger</h3>
            <p className="mt-1 text-xs text-[#A1A1B5]">Complete a 5-question Mathematics battle to boost your rank.</p>
            <Link
              to="/compete"
              className="mt-4 block w-full rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] py-2 text-center text-xs font-semibold text-white"
            >
              Start Challenge
            </Link>
          </GlassCard>
        </div>
      </div>

      {/* Subjects & Upcoming Sessions & Goals */}
      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard hover={false} className="p-6">
          <h2 className="font-display text-base font-bold text-white">Continue Learning</h2>
          <div className="mt-4 space-y-3">
            {(data?.subjects || []).map((s) => (
              <Link
                key={s._id}
                to={`/student/courses?subject=${s._id}`}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090B18]/70 p-3.5 hover:border-[#8B5CF6]/50 transition"
              >
                <div>
                  <div className="font-semibold text-white text-sm">{s.name}</div>
                  <div className="text-xs text-[#71758C]">{s.teacherName || 'Subject Faculty'}</div>
                </div>
                <span className="text-xs font-semibold text-[#38BDF8]">Open →</span>
              </Link>
            ))}
          </div>
        </GlassCard>

        <GlassCard hover={false} className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">Study Goals</h2>
            <Link to="/student/goals" className="text-xs font-semibold text-[#38BDF8] hover:underline">Manage</Link>
          </div>
          <div className="mt-4 space-y-3">
            {(data?.goals || []).length === 0 ? (
              <p className="text-sm text-[#71758C]">No active goals yet.</p>
            ) : (
              data.goals.map((g) => {
                const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
                return (
                  <div key={g._id} className="rounded-xl border border-white/10 bg-[#090B18]/70 p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-white">
                      <span className="flex items-center gap-1.5"><Target className="h-3.5 w-3.5 text-[#34D399]" />{g.title}</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-white/10">
                      <div className="h-1.5 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#34D399]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </GlassCard>

        <GlassCard hover={false} className="p-6">
          <h2 className="font-display text-base font-bold text-white">Upcoming Live Lectures</h2>
          <div className="mt-4 space-y-3">
            {(data?.upcomingSessions || []).length === 0 ? (
              <p className="text-sm text-[#71758C]">No upcoming live lectures scheduled.</p>
            ) : (
              data.upcomingSessions.map((ses) => (
                <div key={ses._id} className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090B18]/70 p-3.5">
                  <div>
                    <div className="font-semibold text-white text-sm">{ses.title}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#A1A1B5]">
                      <Calendar className="h-3.5 w-3.5 text-[#38BDF8]" />
                      {new Date(ses.scheduledAt).toLocaleString()}
                    </div>
                  </div>
                  <Link to={`/live?room=${ses.roomCode}`} className="rounded-lg bg-[#8B5CF6] px-3 py-1.5 text-xs font-semibold text-white">
                    Join
                  </Link>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
