import { useEffect, useState } from 'react';
import { Plus, Target, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [title, setTitle] = useState('');
  const [goalType, setGoalType] = useState('daily');
  const [targetValue, setTargetValue] = useState(2);

  function loadGoals() {
    apiClient.get('/students/goals').then((res) => setGoals(res.data?.data || []));
  }

  useEffect(() => {
    loadGoals();
  }, []);

  async function createGoal(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await apiClient.post('/students/goals', { title, goalType, metric: 'hours', targetValue: Number(targetValue) });
    setTitle('');
    loadGoals();
    toast.success('Study goal added!');
  }

  async function incrementGoal(g) {
    await apiClient.put(`/students/goals/${g._id}`, { currentValue: g.currentValue + 1 });
    loadGoals();
  }

  async function deleteGoal(id) {
    await apiClient.delete(`/students/goals/${id}`);
    setGoals((prev) => prev.filter((g) => g._id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Study Tracking & Goals</h1>
        <p className="text-sm text-[#A1A1B5]">Set daily, weekly, and monthly milestones to level up your streak.</p>
      </div>

      <form onSubmit={createGoal} className="glass-card grid gap-3 rounded-2xl p-5 sm:grid-cols-5">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Study 3 hours daily"
          className="sm:col-span-2 rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2 text-sm text-white"
        />
        <select value={goalType} onChange={(e) => setGoalType(e.target.value)} className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2 text-sm text-white">
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
        <input
          type="number"
          min={1}
          value={targetValue}
          onChange={(e) => setTargetValue(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#090B18]/80 px-3 py-2 text-sm text-white"
        />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" /> Add Goal
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.currentValue / g.targetValue) * 100));
          return (
            <GlassCard key={g._id} className="p-5">
              <div className="flex items-start justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase text-[#38BDF8]">
                  <Target className="h-4 w-4" /> {g.goalType}
                </span>
                <button onClick={() => deleteGoal(g._id)} className="text-[#71758C] hover:text-[#FB7185]">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <h3 className="mt-2 font-display font-bold text-white">{g.title}</h3>
              <div className="mt-3 flex justify-between text-xs text-[#A1A1B5]">
                <span>{g.currentValue} / {g.targetValue} {g.metric}</span>
                <span className="font-bold text-white">{pct}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-white/10">
                <div className="h-2 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#34D399]" style={{ width: `${pct}%` }} />
              </div>
              {g.status !== 'completed' && (
                <button onClick={() => incrementGoal(g)} className="mt-4 w-full rounded-xl border border-white/10 bg-[#090B18]/70 py-1.5 text-xs font-semibold text-white hover:border-[#34D399]/50">
                  + Log Progress
                </button>
              )}
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
