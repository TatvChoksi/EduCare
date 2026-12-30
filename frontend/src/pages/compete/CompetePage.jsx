import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Bot, Crown, Flame, Swords, Trophy, Zap } from 'lucide-react';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function CompetePage() {
  const { user } = useSelector((state) => state.auth);
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [leaderboard, setLeaderboard] = useState([]);
  const [match, setMatch] = useState(null);
  const [answers, setAnswers] = useState({});
  const [standings, setStandings] = useState(null);

  useEffect(() => {
    apiClient.get('/competitions/leaderboard').then((res) => setLeaderboard(res.data?.data || []));
    const stdId = user?.profile?.standardId?._id || user?.profile?.standardId;
    if (stdId) {
      apiClient.get(`/subjects/${stdId}`).then((res) => {
        const list = res.data?.data || [];
        setSubjects(list);
        if (list[0]) setSubjectId(list[0]._id);
      });
    }
  }, [user]);

  async function startChallenge() {
    setStandings(null);
    setAnswers({});
    const res = await apiClient.post('/competitions/match', {
      subjectId,
      difficulty,
      questionCount: 5,
      mode: 'ai_bot'
    });
    setMatch(res.data?.data);
    toast.success('Battle started! Good luck!');
  }

  async function submitMatch() {
    const formatted = (match?.questions || []).map((q) => ({
      questionId: q._id,
      selectedAnswer: answers[q._id] || ''
    }));
    const res = await apiClient.post(`/competitions/${match.competition._id}/submit`, {
      answers: formatted,
      timeTakenMs: 25000
    });
    const list = res.data?.data?.standings || [];
    setStandings(list);
    setMatch(null);
    const winner = list.find((p) => p.rank === 1);
    if (winner && !winner.isBot) {
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
      toast.success('Victory! You defeated the AI Challenger!');
    }
    apiClient.get('/competitions/leaderboard').then((r) => setLeaderboard(r.data?.data || []));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <GlassCard hover={false} className="relative overflow-hidden p-6 border-[#8B5CF6]/30 space-y-4">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#EC4899]/20 blur-3xl" />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#FBBF24] to-[#FB7185] text-white shadow-lg">
                <Swords className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-white">Competitive Quiz Arena</h1>
                <p className="text-xs text-[#A1A1B5]">Battle the EduCare AI Challenger on identical questions to earn XP.</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FBBF24]/15 px-3 py-1 text-xs font-bold text-[#FBBF24]">
              <Flame className="h-3.5 w-3.5" /> +100 XP Bonus
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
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
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#090B18] px-3 py-2.5 text-sm text-white"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <button
              onClick={startChallenge}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] via-[#EC4899] to-[#FB7185] px-4 py-2.5 text-sm font-bold text-white shadow-lg hover:opacity-95 transition"
            >
              <Zap className="h-4 w-4" /> Start Battle
            </button>
          </div>
        </GlassCard>

        {match && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <span>{user?.name}</span>
                <span className="text-[#FB7185] font-display">VS</span>
                <span className="inline-flex items-center gap-1 text-[#22D3EE]">
                  <Bot className="h-4 w-4" /> AI Challenger
                </span>
              </div>
              <span className="text-xs text-[#A1A1B5]">{match.questions.length} Questions</span>
            </div>

            {match.questions.map((q, idx) => (
              <div key={q._id} className="space-y-2.5 border-b border-white/10 pb-4">
                <p className="text-sm font-semibold text-white">
                  <span className="mr-2 text-[#38BDF8]">{idx + 1}.</span>
                  {q.questionText}
                </p>
                {q.options?.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((a) => ({ ...a, [q._id]: opt }))}
                        className={`rounded-xl border p-3 text-left text-xs font-medium transition ${
                          answers[q._id] === opt
                            ? 'border-[#8B5CF6] bg-[#8B5CF6]/20 text-white'
                            : 'border-white/10 bg-[#090B18]/70 text-[#A1A1B5] hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    value={answers[q._id] || ''}
                    onChange={(e) => setAnswers((a) => ({ ...a, [q._id]: e.target.value }))}
                    placeholder="Your answer..."
                    className="w-full rounded-xl border border-white/10 bg-[#090B18] px-3 py-2 text-xs text-white"
                  />
                )}
              </div>
            ))}

            <button
              onClick={submitMatch}
              className="w-full rounded-xl bg-gradient-to-r from-[#34D399] to-[#38BDF8] py-3 text-sm font-bold text-[#090B18]"
            >
              Lock & Submit Battle Answers
            </button>
          </motion.div>
        )}

        {standings && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card rounded-2xl p-6 space-y-3 border-[#34D399]/30"
          >
            <h2 className="font-display text-lg font-bold text-white">Match Standings</h2>
            {standings.map((p) => (
              <div
                key={p._id}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                  p.rank === 1
                    ? 'border-[#FBBF24]/40 bg-[#FBBF24]/10'
                    : 'border-white/10 bg-[#090B18]/70'
                }`}
              >
                <div className="flex items-center gap-2.5 font-semibold text-white">
                  {p.rank === 1 ? <Crown className="h-4 w-4 text-[#FBBF24]" /> : <span className="text-[#71758C]">#{p.rank}</span>}
                  {p.isBot && <Bot className="h-4 w-4 text-[#22D3EE]" />}
                  <span>{p.displayName}</span>
                </div>
                <div className="font-display font-bold text-[#34D399]">
                  {p.score} pts <span className="text-xs text-[#A78BFA]">(+{p.xpEarned} XP)</span>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </div>

      {/* Leaderboard */}
      <GlassCard hover={false} className="p-6 h-fit">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[#FBBF24]" />
          <h2 className="font-display text-base font-bold text-white">XP Leaderboard</h2>
        </div>
        <div className="mt-4 space-y-2.5">
          {leaderboard.map((l, idx) => (
            <div
              key={l._id}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm ${
                idx === 0
                  ? 'border-[#FBBF24]/40 bg-[#FBBF24]/10'
                  : 'border-white/10 bg-[#090B18]/70'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`font-display font-bold ${idx === 0 ? 'text-[#FBBF24]' : 'text-[#71758C]'}`}>
                  #{idx + 1}
                </span>
                <span className="font-semibold text-white">{l.userId?.name}</span>
              </div>
              <span className="font-display font-bold text-[#38BDF8]">{l.totalXP} XP</span>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
