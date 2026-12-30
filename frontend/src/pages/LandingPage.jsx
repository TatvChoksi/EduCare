import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  ChevronDown,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Play,
  ShieldCheck,
  Sparkles,
  Swords,
  Users,
  Video
} from 'lucide-react';
import apiClient from '../api/axios';
import { ProgressRing } from '../components/ui/ProgressRing';

const FEATURES = [
  {
    title: 'AI Doubt Solver',
    desc: 'Context-aware AI study companion trained on your standard, chapter, and video lecture.',
    icon: Bot,
    gradient: 'from-[#8B5CF6] to-[#38BDF8]'
  },
  {
    title: 'Personal Course Captain',
    desc: 'Dedicated mentor for 1:1 live chat, doubt verification, and weekly progress check-ins.',
    icon: Users,
    gradient: 'from-[#38BDF8] to-[#22D3EE]'
  },
  {
    title: 'Smart Learning',
    desc: 'Interactive chapter roadmaps, timestamped private notes, and adaptive revision.',
    icon: BookOpen,
    gradient: 'from-[#22D3EE] to-[#34D399]'
  },
  {
    title: 'Live Classes',
    desc: 'Real-time WebRTC classrooms with attendance tracking and instant notifications.',
    icon: Video,
    gradient: 'from-[#8B5CF6] to-[#EC4899]'
  },
  {
    title: 'Competitive Learning',
    desc: 'Live PvP and AI Challenger quiz battles with XP rewards and global leaderboards.',
    icon: Swords,
    gradient: 'from-[#FBBF24] to-[#FB7185]'
  },
  {
    title: 'Online Examinations',
    desc: 'Chapter, subject, and custom test series with consent-based camera proctoring.',
    icon: ClipboardCheck,
    gradient: 'from-[#34D399] to-[#38BDF8]'
  },
  {
    title: 'Study Analytics',
    desc: 'Visual daily/weekly hours, streak tracking, and chapter-level accuracy breakdowns.',
    icon: BarChart3,
    gradient: 'from-[#8B5CF6] to-[#22D3EE]'
  },
  {
    title: 'Student Community',
    desc: 'Subject-wise discussion forums where peers, tutors, and AI collaborate.',
    icon: Sparkles,
    gradient: 'from-[#38BDF8] to-[#8B5CF6]'
  }
];

const STEPS = [
  { step: '01', title: 'Select your standard', desc: 'Pick Standard 6–12 to unlock curated subjects, chapters, and video lectures.' },
  { step: '02', title: 'Learn with personalized guidance', desc: 'Watch HD lessons, ask EduCare AI, and connect 1:1 with your Course Captain.' },
  { step: '03', title: 'Track progress & level up', desc: 'Build daily streaks, conquer proctored tests, and climb the XP leaderboard.' }
];

const FAQS = [
  { q: 'How does the AI Doubt Solver work?', a: 'EduCare AI reads your active subject, chapter, and lecture context to give clear step-by-step explanations, clearly labeled as AI-generated.' },
  { q: 'What is a Course Captain?', a: 'Every student is paired with an assigned human tutor who answers escalated doubts, hosts live WebRTC sessions, and tracks your goals.' },
  { q: 'Is camera proctoring mandatory for all tests?', a: 'No. Proctoring is only enabled on designated mock exams, starts strictly with your permission, and supports an accommodation option.' }
];

export default function LandingPage() {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [scrolled, setScrolled] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [health, setHealth] = useState({ status: 'checking', db: 'unknown' });

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'tutor'
        ? '/tutor/dashboard'
        : '/student/dashboard';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll);
    apiClient
      .get('/health')
      .then((res) => setHealth({ status: res.data?.success ? 'online' : 'degraded', db: res.data?.data?.database || 'unknown' }))
      .catch(() => setHealth({ status: 'offline', db: 'unreachable' }));
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#090B18] text-[#F8FAFC] bg-grid-pattern relative overflow-x-hidden">
      {/* Ambient glows */}
      <div className="pointer-events-none fixed -top-40 -left-40 h-96 w-96 rounded-full bg-[#8B5CF6]/20 blur-[120px]" />
      <div className="pointer-events-none fixed top-1/3 -right-40 h-96 w-96 rounded-full bg-[#38BDF8]/15 blur-[130px]" />

      {/* Navbar */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled ? 'glass-panel shadow-lg shadow-black/30' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-white shadow-lg shadow-[#8B5CF6]/30">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-white">EduCare</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1B5]">
            <a href="#home" className="hover:text-white transition">Home</a>
            <a href="#subjects" className="hover:text-white transition">Courses</a>
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#how-it-works" className="hover:text-white transition">How It Works</a>
            <a href="#faq" className="hover:text-white transition">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 rounded-full border border-white/10 bg-[#101426]/80 px-3 py-1 text-xs text-[#A1A1B5]">
              <span className={`h-2 w-2 rounded-full ${health.status === 'online' ? 'bg-[#34D399]' : 'bg-[#FBBF24]'}`} />
              Live · {health.db}
            </div>
            {isAuthenticated && user ? (
              <Link
                to={dashboardPath}
                className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#8B5CF6]/25 hover:opacity-95 transition"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="rounded-xl border border-white/10 bg-[#101426]/80 px-4 py-2 text-sm font-semibold text-white hover:bg-[#171C32] transition">
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#8B5CF6]/25 hover:opacity-95 transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="home" className="mx-auto max-w-7xl px-6 pt-14 pb-24 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3.5 py-1.5 text-xs font-semibold text-[#A78BFA]">
              <Sparkles className="h-3.5 w-3.5 text-[#22D3EE]" />
              Next-Generation AI & Tutor Ecosystem
            </span>
            <h1 className="mt-6 font-display text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-6xl">
              LEARN SMARTER.
              <span className="block bg-gradient-to-r from-[#8B5CF6] via-[#38BDF8] to-[#34D399] bg-clip-text text-transparent">
                LEVEL UP FASTER.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-[#A1A1B5]">
              Your learning journey, powered by AI, guided by experts and driven by your ambition.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to={isAuthenticated && user ? dashboardPath : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-[#8B5CF6]/30 hover:scale-[1.02] transition"
              >
                {isAuthenticated && user ? 'Open Dashboard' : 'Start Learning'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#101426] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#171C32] transition"
              >
                <Play className="h-4 w-4 text-[#22D3EE]" />
                Explore Courses
              </a>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-8">
              <div>
                <div className="font-display text-2xl font-bold text-white">Std 6–12</div>
                <div className="text-xs text-[#71758C]">Structured Curriculum</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-[#38BDF8]">24/7 AI</div>
                <div className="text-xs text-[#71758C]">Context Doubt Solver</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-[#34D399]">1:1 Live</div>
                <div className="text-xs text-[#71758C]">Course Captain Mentors</div>
              </div>
            </div>
          </motion.div>

          {/* Futuristic Visual Composition */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative"
          >
            <div className="glass-card relative rounded-3xl p-6 shadow-2xl shadow-[#8B5CF6]/10">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] text-white">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">EduCare AI Companion</div>
                    <div className="text-xs text-[#34D399]">● Active · Standard 10 Math</div>
                  </div>
                </div>
                <span className="rounded-full bg-[#8B5CF6]/20 px-3 py-1 text-xs font-semibold text-[#A78BFA]">
                  +420 XP
                </span>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#090B18]/80 p-4 flex items-center gap-4">
                  <ProgressRing percentage={78} size={74} strokeWidth={6} label="Goal" />
                  <div>
                    <div className="text-xs text-[#A1A1B5]">Daily Target</div>
                    <div className="font-display text-base font-bold text-white">Quadratic Eq.</div>
                    <div className="mt-1 flex items-center gap-1 text-xs text-[#FBBF24]">
                      <Flame className="h-3.5 w-3.5" /> 7-Day Streak
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#090B18]/80 p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#38BDF8]">Quiz Battle</span>
                    <Award className="h-4 w-4 text-[#FBBF24]" />
                  </div>
                  <div className="mt-2 font-display text-lg font-bold text-white">Rank #1</div>
                  <div className="text-xs text-[#34D399]">80% Accuracy · Ready</div>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-[#38BDF8]/20 bg-[#38BDF8]/5 p-4 text-xs text-[#A1A1B5]">
                <span className="font-semibold text-[#38BDF8]">EduCare AI:</span> Discriminant D = b² - 4ac determines whether roots are real and distinct, equal, or complex.
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Bento Grid */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#38BDF8]">Platform Ecosystem</span>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            Everything you need to master every standard
          </h2>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.04 }}
                whileHover={{ y: -4 }}
                className="glass-card rounded-2xl p-6"
              >
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${f.gradient} text-white shadow-lg`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-[#A1A1B5]">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-20">
        <div className="glass-panel rounded-3xl p-8 sm:p-12">
          <div className="max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#34D399]">How It Works</span>
            <h2 className="mt-2 font-display text-3xl font-bold text-white">Three steps to unstoppable momentum</h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((st) => (
              <div key={st.step} className="rounded-2xl border border-white/10 bg-[#090B18]/70 p-6">
                <div className="font-display text-3xl font-extrabold text-[#8B5CF6]">{st.step}</div>
                <h3 className="mt-3 font-display text-lg font-bold text-white">{st.title}</h3>
                <p className="mt-2 text-sm text-[#A1A1B5]">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Subjects */}
      <section id="subjects" className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="font-display text-2xl font-bold text-white">Popular Standard Tracks</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {['Mathematics', 'Science', 'English', 'Social Science'].map((subj) => (
            <div key={subj} className="glass-card rounded-2xl p-5 flex items-center justify-between">
              <div>
                <div className="font-display font-bold text-white">{subj}</div>
                <div className="text-xs text-[#A1A1B5]">Video Lectures · Notes · Exams</div>
              </div>
              <ShieldCheck className="h-5 w-5 text-[#34D399]" />
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-6 py-16">
        <h2 className="text-center font-display text-3xl font-bold text-white">Frequently Asked Questions</h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="glass-card rounded-2xl overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="flex w-full items-center justify-between px-6 py-4 text-left font-semibold text-white"
              >
                <span>{item.q}</span>
                <ChevronDown className={`h-4 w-4 text-[#A1A1B5] transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && <div className="px-6 pb-4 text-sm text-[#A1A1B5]">{item.a}</div>}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#090B18] py-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-[#71758C]">
          <div className="flex items-center gap-2 font-display font-bold text-white">
            <GraduationCap className="h-4 w-4 text-[#8B5CF6]" /> EduCare
          </div>
          <div>© {new Date().getFullYear()} EduCare Learning Ecosystem. Built on MERN + Socket.IO.</div>
        </div>
      </footer>
    </div>
  );
}
