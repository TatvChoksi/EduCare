import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BookOpen, CheckCircle2, FileText, PlayCircle } from 'lucide-react';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

const SUBJECT_GRADIENTS = [
  'from-[#8B5CF6] to-[#38BDF8]',
  'from-[#38BDF8] to-[#34D399]',
  'from-[#EC4899] to-[#8B5CF6]',
  'from-[#FBBF24] to-[#FB7185]'
];

export default function CoursesPage() {
  const { user } = useSelector((state) => state.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(searchParams.get('subject') || '');
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stdId = user?.profile?.standardId?._id || user?.profile?.standardId;
    if (!stdId) {
      setLoading(false);
      return;
    }
    apiClient.get(`/subjects/${stdId}`).then((res) => {
      const list = res.data?.data || [];
      setSubjects(list);
      if (!selectedSubject && list.length > 0) setSelectedSubject(list[0]._id);
      setLoading(false);
    });
  }, [user]);

  useEffect(() => {
    if (!selectedSubject) return;
    apiClient.get(`/chapters/${selectedSubject}`).then((res) => {
      setChapters(res.data?.data?.chapters || []);
    });
  }, [selectedSubject]);

  if (loading) return <div className="h-48 animate-pulse rounded-2xl bg-[#171C32]" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">My Standard Subjects</h1>
        <p className="text-sm text-[#A1A1B5]">Explore your curriculum chapters, HD video lectures, and study notes.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {subjects.map((subj, idx) => {
          const active = selectedSubject === subj._id;
          return (
            <button
              key={subj._id}
              onClick={() => {
                setSelectedSubject(subj._id);
                setSearchParams({ subject: subj._id });
              }}
              className={`glass-card rounded-2xl p-5 text-left transition ${
                active ? 'ring-2 ring-[#8B5CF6] shadow-lg shadow-[#8B5CF6]/20' : 'hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${SUBJECT_GRADIENTS[idx % 4]} text-white`}>
                  <BookOpen className="h-4 w-4" />
                </div>
                <span className="font-display text-sm font-bold text-[#38BDF8]">{subj.completionPercentage}%</span>
              </div>
              <div className="mt-3 font-display text-base font-bold text-white">{subj.name}</div>
              <div className="mt-1 text-xs text-[#A1A1B5]">{subj.totalChapters} chapters · {subj.teacherName}</div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-white/10">
                <div className={`h-1.5 rounded-full bg-gradient-to-r ${SUBJECT_GRADIENTS[idx % 4]}`} style={{ width: `${subj.completionPercentage}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {chapters.length === 0 ? (
          <GlassCard hover={false} className="p-8 text-center text-sm text-[#71758C]">
            No chapters published for this subject yet.
          </GlassCard>
        ) : (
          chapters.map((ch) => (
            <GlassCard key={ch._id} hover={false} className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">Chapter {ch.chapterNumber}</span>
                  <h2 className="font-display text-lg font-bold text-white">{ch.title}</h2>
                  <p className="text-sm text-[#A1A1B5]">{ch.description}</p>
                </div>
                {ch.isCompleted ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/15 px-3 py-1 text-xs font-semibold text-[#34D399]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                  </span>
                ) : (
                  <span className="rounded-full border border-white/10 bg-[#090B18]/70 px-3 py-1 text-xs text-[#A1A1B5]">
                    {ch.completedLectures}/{ch.totalLectures} Lectures
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {ch.lectures.map((lec) => (
                  <Link
                    key={lec._id}
                    to={`/student/lecture/${lec._id}`}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090B18]/70 p-3.5 hover:border-[#38BDF8]/50 transition"
                  >
                    <div className="flex items-center gap-3">
                      <PlayCircle className="h-5 w-5 text-[#38BDF8] shrink-0" />
                      <div>
                        <div className="text-sm font-semibold text-white">{lec.title}</div>
                        <div className="text-xs text-[#71758C]">{Math.round((lec.duration || 0) / 60)} min</div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#8B5CF6]">Watch →</span>
                  </Link>
                ))}
              </div>

              {ch.resources?.length > 0 && (
                <div className="mt-4 border-t border-white/10 pt-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#71758C]">Study Notes & Resources</div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {ch.resources.map((r) => (
                      <div key={r._id} className="rounded-xl border border-white/10 bg-[#090B18]/60 p-3 text-xs">
                        <div className="flex items-center gap-1.5 font-semibold text-white">
                          <FileText className="h-3.5 w-3.5 text-[#8B5CF6]" />
                          {r.title}
                        </div>
                        <p className="mt-1 text-[#A1A1B5] line-clamp-2">{r.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
}
