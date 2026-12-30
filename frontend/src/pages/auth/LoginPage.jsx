import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { GraduationCap, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { setCredentials } from '../../features/auth/authSlice';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required')
});

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isAuthenticated && user) {
      const target = user.role === 'admin' ? '/admin/dashboard' : user.role === 'tutor' ? '/tutor/dashboard' : '/student/dashboard';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values) {
    setServerError('');
    try {
      const res = await apiClient.post('/auth/login', values);
      const loggedUser = res.data?.data?.user;
      dispatch(setCredentials(loggedUser));
      toast.success(`Welcome back, ${loggedUser.name}!`);
      if (loggedUser.role === 'admin') navigate('/admin/dashboard');
      else if (loggedUser.role === 'tutor') navigate('/tutor/dashboard');
      else navigate('/student/dashboard');
    } catch (err) {
      setServerError(err.response?.data?.message || 'Login failed');
    }
  }

  function fillDemo(email, password) {
    setValue('email', email);
    setValue('password', password);
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#090B18] bg-grid-pattern px-4 py-12 overflow-hidden">
      <div className="pointer-events-none absolute -top-32 left-1/4 h-80 w-80 rounded-full bg-[#8B5CF6]/20 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-32 right-1/4 h-80 w-80 rounded-full bg-[#38BDF8]/15 blur-[110px]" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card relative w-full max-w-md rounded-3xl p-8 shadow-2xl"
      >
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#38BDF8] text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-bold text-white">EduCare</span>
        </Link>

        <h1 className="mt-6 font-display text-2xl font-bold text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-[#A1A1B5]">Sign in to continue your learning streak.</p>

        {serverError && (
          <div className="mt-4 rounded-xl border border-[#FB7185]/30 bg-[#FB7185]/10 px-4 py-3 text-sm text-[#FB7185]">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1B5]">Email</label>
            <input
              type="email"
              {...register('email')}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white placeholder-[#71758C] focus:border-[#8B5CF6] focus:outline-none"
              placeholder="you@educare.local"
            />
            {errors.email && <p className="mt-1 text-xs text-[#FB7185]">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1B5]">Password</label>
            <input
              type="password"
              {...register('password')}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white placeholder-[#71758C] focus:border-[#8B5CF6] focus:outline-none"
              placeholder="••••••••"
            />
            {errors.password && <p className="mt-1 text-xs text-[#FB7185]">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#8B5CF6]/25 hover:opacity-95 disabled:opacity-60 transition"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In
          </button>
        </form>

        <div className="mt-6 border-t border-white/10 pt-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#71758C]">
            <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" /> Quick Demo Fill
          </p>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('student@edunova.local', 'Password@123')}
              className="rounded-xl border border-white/10 bg-[#090B18]/70 px-2 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#8B5CF6]/50 transition"
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => fillDemo('tutor@edunova.local', 'Password@123')}
              className="rounded-xl border border-white/10 bg-[#090B18]/70 px-2 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#38BDF8]/50 transition"
            >
              Tutor
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@edunova.local', 'Admin@123456')}
              className="rounded-xl border border-white/10 bg-[#090B18]/70 px-2 py-2 text-xs font-semibold text-[#F8FAFC] hover:border-[#34D399]/50 transition"
            >
              Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-[#A1A1B5]">
          New student?{' '}
          <Link to="/register" className="font-semibold text-[#38BDF8] hover:underline">
            Create an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
