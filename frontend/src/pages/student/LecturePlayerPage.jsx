import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bot, CheckCircle, ChevronLeft, ChevronRight, Heart, NotebookPen, Send, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { GlassCard } from '../../components/ui/GlassCard';

export default function LecturePlayerPage() {
  const { lectureId } = useParams();
  const videoRef = useRef(null);
  const [detail, setDetail] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [activeTab, setActiveTab] = useState('doubts');

  useEffect(() => {
    apiClient.get(`/lectures/detail/${lectureId}`).then((res) => setDetail(res.data?.data));
    apiClient.get(`/lectures/${lectureId}/comments`).then((res) => setComments(res.data?.data || []));
  }, [lectureId]);

  useEffect(() => {
    if (videoRef.current && detail?.progress?.watchedSeconds > 0) {
      videoRef.current.currentTime = detail.progress.watchedSeconds;
    }
  }, [detail]);

  function changeSpeed(rate) {
    setPlaybackRate(rate);
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }

  async function saveProgress(completed = false) {
    const watchedSeconds = Math.floor(videoRef.current?.currentTime || 0);
    await apiClient.post(`/lectures/${lectureId}/progress`, {
      watchedSeconds,
      completed,
      minutesDelta: completed ? 5 : 1
    });
    if (completed) {
      setDetail((prev) => ({ ...prev, progress: { ...prev.progress, completed: true } }));
      toast.success('Lecture marked as completed (+20 XP)');
    }
  }

  async function toggleFavorite() {
    const nextFav = !detail?.progress?.isFavorite;
    await apiClient.post(`/lectures/${lectureId}/progress`, { toggleFavorite: nextFav });
    setDetail((prev) => ({ ...prev, progress: { ...prev.progress, isFavorite: nextFav } }));
  }

  async function postComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    const ts = Math.floor(videoRef.current?.currentTime || 0);
    const res = await apiClient.post(`/lectures/${lectureId}/comments`, {
      content: commentText,
      timestamp: ts
    });
    setComments((prev) => [res.data?.data, ...prev]);
    setCommentText('');
  }

  async function askAIDoubt(e) {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    setAiLoading(true);
    try {
      const res = await apiClient.post('/doubts', {
        subjectId: detail.subject._id,
        chapterId: detail.chapter._id,
        lectureId,
        question: aiQuestion,
        askAI: true
      });
      setAiResult(res.data?.data);
      setAiQuestion('');
    } finally {
      setAiLoading(false);
    }
  }

  async function requestTutor() {
    if (!aiResult?._id) return;
    await apiClient.post(`/doubts/${aiResult._id}/request-tutor`);
    setAiResult((prev) => ({ ...prev, tutorRequested: true }));
    toast.success('Course Captain notified!');
  }

  async function savePrivateNote(e) {
    e.preventDefault();
    if (!noteTitle.trim()) return;
    await apiClient.post('/notes', {
      title: noteTitle,
      content: noteContent,
      subjectId: detail.subject?._id,
      chapterId: detail.chapter?._id,
      lectureId,
      videoTimestamp: Math.floor(videoRef.current?.currentTime || 0)
    });
    setNoteTitle('');
    setNoteContent('');
    toast.success('Private note saved!');
  }

  if (!detail) return <div className="h-64 animate-pulse rounded-2xl bg-[#171C32]" />;

  const { lecture, chapter, subject, progress, prevLecture, nextLecture, resources } = detail;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <GlassCard hover={false} className="overflow-hidden">
          <video
            ref={videoRef}
            src={lecture.videoUrl}
            controls
            onPause={() => saveProgress(false)}
            onEnded={() => saveProgress(true)}
            className="aspect-video w-full bg-black"
          />

          <div className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#38BDF8]">{subject?.name} · {chapter?.title}</div>
                <h1 className="font-display text-xl font-bold text-white">{lecture.title}</h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[1, 1.25, 1.5, 2].map((r) => (
                  <button
                    key={r}
                    onClick={() => changeSpeed(r)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${playbackRate === r ? 'bg-[#8B5CF6] text-white' : 'bg-white/5 text-[#A1A1B5]'}`}
                  >
                    {r}x
                  </button>
                ))}
                <button
                  onClick={toggleFavorite}
                  className={`rounded-lg border p-2 ${progress.isFavorite ? 'border-[#FB7185]/40 bg-[#FB7185]/15 text-[#FB7185]' : 'border-white/10 text-[#A1A1B5]'}`}
                >
                  <Heart className="h-4 w-4" />
                </button>
                <button
                  onClick={() => saveProgress(true)}
                  className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    progress.completed ? 'bg-[#34D399]/15 text-[#34D399]' : 'bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] text-white'
                  }`}
                >
                  <CheckCircle className="h-4 w-4" />
                  {progress.completed ? 'Completed' : 'Mark Completed'}
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm text-[#A1A1B5]">{lecture.description}</p>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
              {prevLecture ? (
                <Link to={`/student/lecture/${prevLecture._id}`} className="flex items-center gap-1 text-xs font-semibold text-[#A1A1B5] hover:text-white">
                  <ChevronLeft className="h-4 w-4" /> {prevLecture.title}
                </Link>
              ) : <span />}
              {nextLecture ? (
                <Link to={`/student/lecture/${nextLecture._id}`} className="flex items-center gap-1 text-xs font-semibold text-[#38BDF8] hover:underline">
                  {nextLecture.title} <ChevronRight className="h-4 w-4" />
                </Link>
              ) : <span />}
            </div>
          </div>
        </GlassCard>

        {/* Below Video Tabs */}
        <GlassCard hover={false} className="p-5">
          <div className="flex gap-2 border-b border-white/10 pb-3">
            {['doubts', 'resources'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize ${
                  activeTab === tab ? 'bg-[#8B5CF6]/20 text-[#A78BFA]' : 'text-[#A1A1B5] hover:text-white'
                }`}
              >
                {tab === 'doubts' ? 'Video Doubts' : 'Chapter Resources'}
              </button>
            ))}
          </div>

          {activeTab === 'doubts' ? (
            <div className="mt-4">
              <form onSubmit={postComment} className="flex gap-2">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Ask a question (auto-tags current timestamp)..."
                  className="flex-1 rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2 text-sm text-white"
                />
                <button type="submit" className="rounded-xl bg-[#8B5CF6] px-4 py-2 text-white">
                  <Send className="h-4 w-4" />
                </button>
              </form>
              <div className="mt-4 space-y-3">
                {comments.map((c) => (
                  <div key={c._id} className="rounded-xl border border-white/10 bg-[#090B18]/60 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">{c.studentId?.name}</span>
                      {c.timestamp !== null && (
                        <span className="rounded bg-[#38BDF8]/15 px-2 py-0.5 font-mono text-[#38BDF8]">
                          {Math.floor(c.timestamp / 60)}:{String(c.timestamp % 60).padStart(2, '0')}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[#A1A1B5]">{c.content}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {(resources || []).map((r) => (
                <div key={r._id} className="rounded-xl border border-white/10 bg-[#090B18]/60 p-3.5 text-xs">
                  <div className="font-semibold text-white">{r.title}</div>
                  <p className="mt-1 text-[#A1A1B5]">{r.content}</p>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Right Column: AI Doubt Assistant + Private Note */}
      <div className="space-y-6">
        <GlassCard hover={false} className="p-5 border-[#8B5CF6]/30">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#22D3EE]" />
            <h2 className="font-display text-base font-bold text-white">EduCare AI Assistant</h2>
          </div>
          <p className="mt-1 text-xs text-[#71758C]">AI responses are clearly labeled and never replace verified tutor answers.</p>

          <form onSubmit={askAIDoubt} className="mt-3 space-y-2">
            <textarea
              rows={3}
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="Ask a doubt about this lecture..."
              className="w-full rounded-xl border border-white/10 bg-[#090B18]/80 p-3 text-sm text-white"
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="w-full rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] py-2.5 text-xs font-semibold text-white"
            >
              {aiLoading ? 'Thinking...' : 'Ask EduCare AI'}
            </button>
          </form>

          {aiResult?.AIResponse?.text && (
            <div className="mt-4 rounded-xl border border-[#22D3EE]/30 bg-[#22D3EE]/5 p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#22D3EE]">
                <Bot className="h-4 w-4" /> AI Answer (Unverified)
              </div>
              <p className="mt-2 whitespace-pre-line text-[#F8FAFC]">{aiResult.AIResponse.text}</p>
              <button
                onClick={requestTutor}
                disabled={aiResult.tutorRequested}
                className="mt-3 rounded-lg border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3 py-1.5 font-semibold text-[#A78BFA]"
              >
                {aiResult.tutorRequested ? 'Tutor Notified' : 'Request Tutor Assistance'}
              </button>
            </div>
          )}
        </GlassCard>

        <GlassCard hover={false} className="p-5">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-5 w-5 text-[#38BDF8]" />
            <h2 className="font-display text-base font-bold text-white">Quick Private Note</h2>
          </div>
          <form onSubmit={savePrivateNote} className="mt-3 space-y-2">
            <input
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title..."
              className="w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3 py-2 text-sm text-white"
            />
            <textarea
              rows={4}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write private notes (only visible to you)..."
              className="w-full rounded-xl border border-white/10 bg-[#090B18]/80 p-3 text-sm text-white"
            />
            <button type="submit" className="w-full rounded-xl border border-white/10 bg-[#171C32] py-2 text-xs font-semibold text-white hover:border-[#38BDF8]/50">
              Save Private Note
            </button>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
