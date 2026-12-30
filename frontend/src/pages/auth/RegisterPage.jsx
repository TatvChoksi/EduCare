import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { GraduationCap, Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../../api/axios';
import { setCredentials } from '../../features/auth/authSlice';

const registerSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  mobile: z.string().min(8, 'Valid mobile number is required'),
  password: z.string().min(8, 'Minimum 8 characters'),
  standardId: z.string().min(1, 'Select your standard')
});

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [standards, setStandards] = useState([]);
  const [error, setError] = useState('');
  const [otpStep, setOtpStep] = useState(null);
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      const target = user.role === 'admin' ? '/admin/dashboard' : user.role === 'tutor' ? '/tutor/dashboard' : '/student/dashboard';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(registerSchema) });

  useEffect(() => {
    apiClient.get('/standards').then((res) => setStandards(res.data?.data || [])).catch(() => {});
  }, []);

  async function onSubmit(values) {
    setError('');
    try {
      const res = await apiClient.post('/auth/register', values);
      const d = res.data?.data || {};
      setOtpStep({
        email: values.email,
        password: values.password,
        emailSent: Boolean(d.emailSent),
        devOtp: d.devOtp || ''
      });
      setCooldown(30);
      toast.success(d.emailSent ? 'OTP sent to your email inbox!' : 'Account created! Enter the OTP to verify.');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  }

  async function handleResendOtp() {
    if (!otpStep?.email || cooldown > 0) return;
    setResending(true);
    setError('');
    try {
      const res = await apiClient.post('/auth/resend-otp', { email: otpStep.email });
      const d = res.data?.data || {};
      setOtpStep((prev) => ({
        ...prev,
        emailSent: Boolean(d.emailSent),
        devOtp: d.devOtp || ''
      }));
      setCooldown(30);
      toast.success(d.emailSent ? 'New OTP sent to your email!' : 'New OTP generated!');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not resend OTP');
    } finally {
      setResending(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/auth/verify-email', { email: otpStep.email, otp });
      const loginRes = await apiClient.post('/auth/login', {
        email: otpStep.email,
        password: otpStep.password
      });
      dispatch(setCredentials(loginRes.data?.data?.user));
      toast.success('Welcome to EduCare!');
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed');
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#090B18] bg-grid-pattern px-4 py-12 overflow-hidden">
      <div className="pointer-events-none absolute -top-32 right-1/4 h-80 w-80 rounded-full bg-[#8B5CF6]/20 blur-[110px]" />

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

        {!otpStep ? (
          <>
            <h1 className="mt-6 font-display text-2xl font-bold text-white">Create Student Account</h1>
            <p className="mt-1 text-sm text-[#A1A1B5]">Select your standard and launch your learning journey.</p>
            {error && <div className="mt-4 rounded-xl border border-[#FB7185]/30 bg-[#FB7185]/10 px-4 py-3 text-sm text-[#FB7185]">{error}</div>}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1B5]">Full Name</label>
                <input {...register('name')} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white" />
                {errors.name && <p className="mt-1 text-xs text-[#FB7185]">{errors.name.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1B5]">Email</label>
                <input type="email" {...register('email')} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white" />
                {errors.email && <p className="mt-1 text-xs text-[#FB7185]">{errors.email.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1B5]">Mobile Number</label>
                <input {...register('mobile')} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white" />
                {errors.mobile && <p className="mt-1 text-xs text-[#FB7185]">{errors.mobile.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1B5]">Academic Standard</label>
                <select {...register('standardId')} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090B18] px-3.5 py-2.5 text-sm text-white">
                  <option value="">Select Standard</option>
                  {standards.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {errors.standardId && <p className="mt-1 text-xs text-[#FB7185]">{errors.standardId.message}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A1A1B5]">Password</label>
                <input type="password" {...register('password')} className="mt-1 w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-3.5 py-2.5 text-sm text-white" />
                {errors.password && <p className="mt-1 text-xs text-[#FB7185]">{errors.password.message}</p>}
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-3 text-sm font-semibold text-white"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Register
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#34D399]/30 bg-[#34D399]/10 px-3 py-1 text-xs font-semibold text-[#34D399]">
              <MailCheck className="h-3.5 w-3.5" />
              {otpStep.emailSent ? 'OTP sent to your inbox' : 'Dev Fallback Mode'}
            </div>
            <h1 className="font-display text-2xl font-bold text-white">Verify Email OTP</h1>
            <p className="text-sm text-[#A1A1B5]">
              Enter the 6-digit OTP sent to <strong className="text-white">{otpStep.email}</strong>.
            </p>
            {otpStep.devOtp && (
              <div className="rounded-xl border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-3.5 py-2.5 text-xs text-[#FBBF24]">
                Dev Mode OTP (configure SMTP in <code>backend/.env</code> for real emails):{' '}
                <strong className="font-mono text-sm">{otpStep.devOtp}</strong>
              </div>
            )}
            {error && <div className="rounded-xl border border-[#FB7185]/30 bg-[#FB7185]/10 px-4 py-3 text-sm text-[#FB7185]">{error}</div>}
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit OTP"
              maxLength={6}
              className="w-full rounded-xl border border-white/10 bg-[#090B18]/80 px-4 py-3 text-center font-mono text-xl tracking-[0.5em] text-white"
            />
            <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] px-4 py-3 text-sm font-semibold text-white">
              Verify & Launch Dashboard
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || resending}
              onClick={handleResendOtp}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#090B18]/60 py-2 text-xs font-semibold text-[#A1A1B5] hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`} />
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#A1A1B5]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#38BDF8] hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
