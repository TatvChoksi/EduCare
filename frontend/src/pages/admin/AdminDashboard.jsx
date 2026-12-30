import { useEffect, useState } from 'react';
import { BookOpen, ClipboardCheck, ShieldAlert, Users } from 'lucide-react';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    apiClient.get('/admin/dashboard').then((res) => setStats(res.data?.data));
  }, []);

  const cards = [
    { label: 'Total Students', value: stats?.totalStudents ?? 0, icon: Users, border: 'border-l-[#8B5CF6]' },
    { label: 'Total Tutors', value: stats?.totalTutors ?? 0, icon: Users, border: 'border-l-[#38BDF8]' },
    { label: 'Total Subjects', value: stats?.totalSubjects ?? 0, icon: BookOpen, border: 'border-l-[#34D399]' },
    { label: 'Total Exams', value: stats?.totalExams ?? 0, icon: ClipboardCheck, border: 'border-l-[#22D3EE]' },
    { label: 'Pending Reports', value: stats?.pendingReports ?? 0, icon: ShieldAlert, border: 'border-l-[#FB7185]' }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">EduCare Admin Control Center</h1>
        <p className="text-sm text-[#A1A1B5]">Manage users, Course Captain assignments, curriculum, exams, and moderation.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <GlassCard key={c.label} className={`p-5 border-l-4 ${c.border}`}>
              <div className="flex items-center justify-between text-[#A1A1B5]">
                <span className="text-xs font-semibold uppercase">{c.label}</span>
                <Icon className="h-4 w-4 text-[#38BDF8]" />
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-white">
                <AnimatedCounter value={c.value} />
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
