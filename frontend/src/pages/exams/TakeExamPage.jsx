import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, Camera, CheckCircle2, Clock, Flag, ShieldCheck } from 'lucide-react';
import confetti from 'canvas-confetti';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { ProgressRing } from '../../components/ui/ProgressRing';

export default function TakeExamPage() {
  const { id } = useParams();
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [examInfo, setExamInfo] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [visited, setVisited] = useState({ 0: true });
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [accommodation, setAccommodation] = useState(false);
  const [warnings, setWarnings] = useState(0);

  useEffect(() => {
    apiClient.get(`/exams/${id}`).then((res) => setExamInfo(res.data?.data));
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [id]);

  async function enableCameraPreview() {
    setCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraReady(true);
      toast.success('Camera verified for proctored mode.');
    } catch {
      setCameraError('Camera permission denied or unavailable. You may request camera accommodation if needed.');
    }
  }

  async function handleStart() {
    const res = await apiClient.post(`/exams/${id}/start`, { cameraAccommodation: accommodation });
    const d = res.data?.data;
    setAttempt(d.attempt);
    setQuestions(d.questions || []);
    setSecondsLeft((d.exam.duration || 20) * 60);
    setVisited({ 0: true });
  }

  function goToQuestion(idx) {
    setCurrentIdx(idx);
    setVisited((v) => ({ ...v, [idx]: true }));
  }

  useEffect(() => {
    if (!attempt || result) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const onVisibility = () => {
      if (document.hidden) {
        setWarnings((w) => w + 1);
        toast.warning('Warning: Leaving the exam screen is logged for review.');
        apiClient
          .post(`/exams/${id}/proctor-event`, {
            attemptId: attempt._id,
            type: 'tab_switch',
            details: 'Student left exam tab'
          })
          .catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [attempt, result]);

  async function handleSubmit(autoSubmitted = false) {
    if (!attempt) return;
    const formatted = questions.map((q) => ({
      questionId: q._id,
      selectedAnswer: answers[q._id] ?? null,
      isMarkedForReview: Boolean(marked[q._id])
    }));

    await apiClient.post(`/exams/${id}/submit`, {
      attemptId: attempt._id,
      answers: formatted,
      autoSubmitted
    });

    streamRef.current?.getTracks().forEach((t) => t.stop());
    const res = await apiClient.get(`/exams/${id}/result`);
    const resData = res.data?.data;
    setResult(resData);
    if ((resData?.attempt?.percentage || 0) >= 80) {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    }
    toast.success('Examination submitted!');
  }

  if (!examInfo) return <div className="h-48 animate-pulse rounded-2xl bg-[#171C32]" />;

  // Results Screen
  if (result) {
    const { attempt: resAttempt, answers: resAnswers } = result;
    return (
      <div className="space-y-6">
        <div className="glass-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#34D399]/15 px-3 py-1 text-xs font-semibold text-[#34D399]">
                <CheckCircle2 className="h-4 w-4" /> Examination Submitted
              </div>
              <h1 className="mt-3 font-display text-2xl font-bold text-white">{examInfo.title} — Results</h1>
              <p className="mt-1 text-sm text-[#A1A1B5]">
                {(resAttempt.percentage || 0) >= 80
                  ? 'Outstanding work! You mastered this assessment.'
                  : 'Good effort! Review the explanations below to strengthen weak areas.'}
              </p>
              <Link
                to="/exams"
                className="mt-4 inline-block rounded-xl border border-white/10 bg-[#090B18]/80 px-4 py-2 text-xs font-semibold text-white hover:border-[#38BDF8]/50"
              >
                ← Back to Examinations
              </Link>
            </div>
            <ProgressRing percentage={resAttempt.percentage || 0} size={110} strokeWidth={8} label="Score" />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#090B18]/70 p-4">
              <div className="text-xs text-[#71758C]">Total Score</div>
              <div className="mt-1 font-display text-2xl font-bold text-white">
                {resAttempt.score} / {resAttempt.totalMarks}
              </div>
            </div>
            <div className="rounded-xl border border-[#38BDF8]/25 bg-[#38BDF8]/10 p-4">
              <div className="text-xs text-[#38BDF8]">Percentage</div>
              <div className="mt-1 font-display text-2xl font-bold text-white">{resAttempt.percentage}%</div>
            </div>
            <div className="rounded-xl border border-[#34D399]/25 bg-[#34D399]/10 p-4">
              <div className="text-xs text-[#34D399]">Correct</div>
              <div className="mt-1 font-display text-2xl font-bold text-white">{resAttempt.correctCount}</div>
            </div>
            <div className="rounded-xl border border-[#FB7185]/25 bg-[#FB7185]/10 p-4">
              <div className="text-xs text-[#FB7185]">Incorrect</div>
              <div className="mt-1 font-display text-2xl font-bold text-white">{resAttempt.incorrectCount}</div>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {(resAnswers || []).map((a, i) => (
            <div key={a._id} className="rounded-2xl border border-white/10 bg-[#101426] p-5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#A1A1B5]">Question {i + 1}</span>
                <span className={a.isCorrect ? 'text-[#34D399]' : 'text-[#FB7185]'}>
                  {a.isCorrect ? `+${a.marksAwarded} marks` : `${a.marksAwarded} marks`}
                </span>
              </div>
              <p className="mt-1.5 font-medium text-white">{a.questionId?.questionText}</p>
              <div className="mt-2 text-xs text-[#A1A1B5]">
                Your answer: <strong className="text-white">{String(a.selectedAnswer ?? 'Unattempted')}</strong>
                {a.questionId?.correctAnswer !== undefined && (
                  <>
                    {' '}
                    · Correct answer: <strong className="text-[#34D399]">{String(a.questionId.correctAnswer)}</strong>
                  </>
                )}
              </div>
              {a.questionId?.explanation && (
                <p className="mt-2.5 rounded-xl border border-white/10 bg-[#090B18]/70 p-3 text-xs text-[#A1A1B5]">
                  {a.questionId.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Instructions Screen (distraction-free)
  if (!attempt) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-[#101426] p-8 space-y-6 shadow-xl">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8B5CF6]/15 px-3 py-1 text-xs font-semibold text-[#A78BFA]">
            <ShieldCheck className="h-3.5 w-3.5" /> Exam Instructions
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-white">{examInfo.title}</h1>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-white/10 bg-[#090B18]/70 p-3.5">
            <div className="text-xs text-[#71758C]">Duration</div>
            <div className="mt-1 font-display font-bold text-white">{examInfo.duration} mins</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#090B18]/70 p-3.5">
            <div className="text-xs text-[#71758C]">Total Marks</div>
            <div className="mt-1 font-display font-bold text-white">{examInfo.totalMarks}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#090B18]/70 p-3.5">
            <div className="text-xs text-[#71758C]">Negative Marking</div>
            <div className="mt-1 font-display font-bold text-white">{examInfo.negativeMarking ? 'Enabled' : 'No'}</div>
          </div>
        </div>

        {examInfo.isProctored && (
          <div className="rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/10 p-4 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-[#FBBF24] text-sm">
              <Camera className="h-4 w-4" /> Camera Proctoring & Privacy Notice
            </div>
            <p className="text-xs text-[#FDE68A]">
              Camera preview starts only after your explicit permission. Video footage is not recorded or stored by default; only timestamped screen/camera events are logged for authorized human review.
            </p>
            <video ref={videoRef} autoPlay muted playsInline className="h-40 w-60 rounded-xl border border-white/10 bg-black object-cover" />
            {cameraError && <p className="text-xs text-[#FB7185]">{cameraError}</p>}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={enableCameraPreview}
                className="rounded-xl bg-[#090B18] border border-white/10 px-4 py-2 text-xs font-semibold text-white hover:border-[#34D399]/50"
              >
                {cameraReady ? 'Camera Verified ✓' : 'Enable Camera Preview'}
              </button>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#FDE68A]">
                <input
                  type="checkbox"
                  checked={accommodation}
                  onChange={(e) => setAccommodation(e.target.checked)}
                  className="accent-[#FBBF24]"
                />
                Request accommodation (unable to use camera)
              </label>
            </div>
          </div>
        )}

        <button
          onClick={handleStart}
          disabled={examInfo.isProctored && !cameraReady && !accommodation}
          className="w-full rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] py-3 text-sm font-semibold text-white shadow-lg disabled:opacity-50"
        >
          Start Examination
        </button>
      </div>
    );
  }

  // Distraction-Free Active Exam Screen
  const q = questions[currentIdx];

  return (
    <div className="grid gap-6 lg:grid-cols-4">
      <div className="lg:col-span-3 rounded-2xl border border-white/10 bg-[#101426] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="font-display font-bold text-white">
            Question {currentIdx + 1} <span className="text-[#71758C] font-normal">of {questions.length}</span>
          </div>
          <div className="flex items-center gap-3">
            {warnings > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FB7185]/15 px-3 py-1 text-xs font-semibold text-[#FB7185]">
                <AlertTriangle className="h-3.5 w-3.5" /> {warnings} warning(s)
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 font-mono text-sm font-bold ${
                secondsLeft < 60
                  ? 'border-[#FB7185]/40 bg-[#FB7185]/15 text-[#FB7185]'
                  : 'border-white/10 bg-[#090B18] text-[#38BDF8]'
              }`}
            >
              <Clock className="h-4 w-4" />
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          </div>
        </div>

        {q && (
          <div className="space-y-4">
            <p className="text-base leading-relaxed font-medium text-white">{q.questionText}</p>
            {q.options?.length > 0 ? (
              <div className="space-y-2.5">
                {q.options.map((opt) => {
                  const isMsq = q.questionType === 'msq';
                  const currentVal = answers[q._id];
                  const checked = isMsq ? (currentVal || []).includes(opt) : currentVal === opt;
                  return (
                    <label
                      key={opt}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm transition ${
                        checked
                          ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-white'
                          : 'border-white/10 bg-[#090B18]/70 text-[#A1A1B5] hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <input
                        type={isMsq ? 'checkbox' : 'radio'}
                        name={q._id}
                        checked={checked}
                        className="accent-[#8B5CF6]"
                        onChange={() => {
                          if (isMsq) {
                            const prev = currentVal || [];
                            const next = prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt];
                            setAnswers((a) => ({ ...a, [q._id]: next }));
                          } else {
                            setAnswers((a) => ({ ...a, [q._id]: opt }));
                          }
                        }}
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <input
                value={answers[q._id] || ''}
                onChange={(e) => setAnswers((a) => ({ ...a, [q._id]: e.target.value }))}
                placeholder="Type your answer..."
                className="w-full rounded-xl border border-white/10 bg-[#090B18] px-4 py-3 text-sm text-white focus:border-[#8B5CF6] focus:outline-none"
              />
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <button
            onClick={() => setMarked((m) => ({ ...m, [q._id]: !m[q._id] }))}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              marked[q?._id]
                ? 'border-[#FBBF24]/50 bg-[#FBBF24]/15 text-[#FBBF24]'
                : 'border-white/10 bg-[#090B18] text-[#A1A1B5] hover:text-white'
            }`}
          >
            <Flag className="h-3.5 w-3.5" /> {marked[q?._id] ? 'Marked for Review' : 'Mark for Review'}
          </button>
          <div className="flex gap-2">
            <button
              disabled={currentIdx === 0}
              onClick={() => goToQuestion(currentIdx - 1)}
              className="rounded-xl border border-white/10 bg-[#090B18] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              Previous
            </button>
            {currentIdx < questions.length - 1 ? (
              <button
                onClick={() => goToQuestion(currentIdx + 1)}
                className="rounded-xl bg-[#8B5CF6] px-5 py-2 text-xs font-semibold text-white hover:bg-[#7C3AED]"
              >
                Next
              </button>
            ) : (
              <button
                onClick={() => handleSubmit(false)}
                className="rounded-xl bg-[#34D399] px-5 py-2 text-xs font-semibold text-[#090B18]"
              >
                Submit Exam
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right Panel: Question Palette & Legend */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-[#101426] p-5">
          <h3 className="font-display text-sm font-bold text-white">Question Navigation</h3>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {questions.map((item, idx) => (
              <button
                key={item._id}
                onClick={() => goToQuestion(idx)}
                className={`h-9 rounded-lg text-xs font-bold transition ${
                  idx === currentIdx
                    ? 'bg-[#8B5CF6] text-white ring-2 ring-[#38BDF8]'
                    : marked[item._id]
                      ? 'bg-[#FBBF24]/20 text-[#FBBF24] border border-[#FBBF24]/40'
                      : answers[item._id]
                        ? 'bg-[#34D399]/20 text-[#34D399] border border-[#34D399]/40'
                        : visited[idx]
                          ? 'bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/30'
                          : 'bg-[#090B18] text-[#71758C] border border-white/10'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 text-[10px] text-[#A1A1B5]">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-[#34D399]/50" /> Answered</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-[#FBBF24]/50" /> Review</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-[#FB7185]/40" /> Not Answered</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-[#090B18] border border-white/20" /> Not Visited</span>
          </div>

          <button
            onClick={() => handleSubmit(false)}
            className="mt-5 w-full rounded-xl bg-gradient-to-r from-[#34D399] to-[#38BDF8] py-2.5 text-xs font-bold text-[#090B18]"
          >
            Finish & Submit
          </button>
        </div>

        {examInfo.isProctored && cameraReady && (
          <div className="rounded-2xl border border-white/10 bg-[#101426] p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#34D399]">
              <span className="h-2 w-2 rounded-full bg-[#34D399]" /> Camera Active
            </div>
            <video ref={videoRef} autoPlay muted playsInline className="w-full rounded-xl bg-black object-cover" />
          </div>
        )}
      </div>
    </div>
  );
}
