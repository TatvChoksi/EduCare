import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Flame, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function ProfilePage() {
  const [data, setData] = useState(null);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    apiClient.get('/students/profile').then((res) => {
      const d = res.data?.data;
      setData(d);
      setName(d?.user?.name || '');
      setMobile(d?.user?.mobile || '');
      setBio(d?.profile?.bio || '');
    });
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    await apiClient.put('/students/profile', { name, mobile, bio });
    toast.success('Profile updated!');
  }

  if (!data) return <div className="h-48 animate-pulse rounded-2xl bg-[#171C32]" />;

  return (
    <div className="space-y-6">
      {/* Banner */}
      <GlassCard hover={false} className="p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] font-display text-2xl font-bold text-white shadow-lg">
            {data.user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">{data.user?.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#A1A1B5]">
              <span>{data.profile?.standardId?.name}</span>
              <span className="flex items-center gap-1 text-[#FBBF24]"><Flame className="h-3.5 w-3.5" /> {data.profile?.currentStreak || 0}d streak</span>
              <span className="flex items-center gap-1 text-[#34D399]"><Trophy className="h-3.5 w-3.5" /> {data.profile?.totalXP || 0} XP</span>
            </div>
          </div>
        </div>
        <div className="text-xs text-[#A1A1B5]">
          Course Captain: <strong className="text-white">{data.profile?.assignedTutorId?.name || 'Unassigned'}</strong>
        </div>
      </GlassCard>

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleSave} className="lg:col-span-2 glass-card rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Edit Personal Information</h2>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#A1A1B5]">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#A1A1B5]">Mobile</label>
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[#A1A1B5]">Bio</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090B18]/80 p-3 text-sm text-white" />
          </div>
          <button type="submit" className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-5 py-2.5 text-sm font-semibold text-white">
            Save Changes
          </button>
        </form>

        <GlassCard hover={false} className="p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-white">Achievements & Badges</h2>
          {(data.achievements || []).length === 0 ? (
            <p className="text-sm text-[#71758C]">Complete lectures and score 80%+ on exams to unlock badges!</p>
          ) : (
            data.achievements.map((ua) => (
              <div key={ua._id} className="flex items-center gap-3 rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-3">
                <Award className="h-5 w-5 text-[#FBBF24]" />
                <div>
                  <div className="text-sm font-bold text-white">{ua.achievementId?.title}</div>
                  <div className="text-xs text-[#A1A1B5]">{ua.achievementId?.description}</div>
                </div>
              </div>
            ))
          )}
          <div className="border-t border-white/10 pt-4 text-xs text-[#A1A1B5] flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" /> Verified EduCare Member
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
