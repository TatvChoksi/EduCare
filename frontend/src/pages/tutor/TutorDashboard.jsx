import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Bot, Users } from 'lucide-react';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';

export default function TutorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/tutor/dashboard')
      .then((res) => setData(res.data?.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-48 animate-pulse rounded-2xl bg-[#171C32]" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Course Captain Command Center</h1>
          <p className="text-sm text-[#A1A1B5]">Monitor assigned students, verify AI doubts, and host live WebRTC sessions.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/tutor/doubts" className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2 text-sm font-semibold text-white">
            Review Doubts
          </Link>
          <Link to="/tutor/sessions" className="rounded-xl border border-white/10 bg-[#101426] px-4 py-2 text-sm font-semibold text-white hover:bg-[#171C32]">
            Schedule Live Class
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard className="p-5 border-l-4 border-l-[#8B5CF6]">
          <div className="flex items-center justify-between text-[#A1A1B5]">
            <span className="text-xs font-semibold uppercase">Assigned Students</span>
            <Users className="h-5 w-5 text-[#8B5CF6]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={data?.totalAssignedStudents || 0} />
          </div>
        </GlassCard>

        <GlassCard className="p-5 border-l-4 border-l-[#34D399]">
          <div className="flex items-center justify-between text-[#A1A1B5]">
            <span className="text-xs font-semibold uppercase">Online Now</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#34D399] animate-pulse" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={data?.onlineStudentsCount || 0} />
          </div>
        </GlassCard>

        <GlassCard className="p-5 border-l-4 border-l-[#FBBF24]">
          <div className="flex items-center justify-between text-[#A1A1B5]">
            <span className="text-xs font-semibold uppercase">Pending Doubts</span>
            <Bot className="h-5 w-5 text-[#FBBF24]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={data?.pendingDoubtsCount || 0} />
          </div>
        </GlassCard>

        <GlassCard className="p-5 border-l-4 border-l-[#FB7185]">
          <div className="flex items-center justify-between text-[#A1A1B5]">
            <span className="text-xs font-semibold uppercase">Need Support (&lt;50%)</span>
            <AlertCircle className="h-5 w-5 text-[#FB7185]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">
            <AnimatedCounter value={data?.lowPerformingCount || 0} />
          </div>
        </GlassCard>
      </div>

      <GlassCard hover={false} className="p-6">
        <h2 className="font-display text-base font-bold text-white">Assigned Students Overview</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase text-[#71758C]">
              <tr>
                <th className="py-2.5">Student</th>
                <th className="py-2.5">Standard</th>
                <th className="py-2.5">Status</th>
                <th className="py-2.5">Lectures</th>
                <th className="py-2.5">Avg Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(data?.students || []).map((s) => (
                <tr key={s._id} className="hover:bg-white/5">
                  <td className="py-3 font-semibold text-white">{s.userId?.name}</td>
                  <td className="py-3 text-[#A1A1B5]">{s.standardId?.name}</td>
                  <td className="py-3">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.isOnline ? 'bg-[#34D399]/15 text-[#34D399]' : 'bg-white/5 text-[#71758C]'}`}>
                      {s.isOnline ? 'Online' : 'Offline'}
                    </span>
                  </td>
                  <td className="py-3 text-[#A1A1B5]">{s.studyStats?.completedLectures || 0}</td>
                  <td className="py-3 font-bold text-[#38BDF8]">{s.studyStats?.averageTestScore || 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}
