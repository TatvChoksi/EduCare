import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { StudentProfile } from '../models/StudentProfile.js';
import { TutorProfile } from '../models/TutorProfile.js';
import { Standard } from '../models/Standard.js';
import { Enrollment } from '../models/Enrollment.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { AppError } from '../utils/AppError.js';
import {
  generateOTP,
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from '../utils/token.js';
import { sendOTPEmail, sendPasswordResetEmail } from './email.service.js';
import { env } from '../config/env.js';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

async function issueSessionTokens(user, meta = {}) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const csrfToken = generateRandomToken(24);

  await RefreshToken.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    userAgent: meta.userAgent || '',
    ip: meta.ip || ''
  });

  return { accessToken, refreshToken, csrfToken };
}

export async function registerStudent({ name, email, mobile, password, standardId }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const standard = await Standard.findById(standardId);
  if (!standard || !standard.isActive) {
    throw new AppError('Selected academic standard is invalid or inactive', 400);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const otp = generateOTP();
  const otpHash = hashToken(otp);

  const user = await User.create({
    name,
    email,
    mobile,
    passwordHash,
    role: 'student',
    isVerified: false,
    otpHash,
    otpExpiresAt: new Date(Date.now() + 15 * 60 * 1000)
  });

  await StudentProfile.create({
    userId: user._id,
    standardId: standard._id
  });

  await Enrollment.create({
    studentId: user._id,
    standardId: standard._id
  });

  const emailResult = await sendOTPEmail(email, name, otp);

  return {
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified
    },
    emailSent: Boolean(emailResult.delivered),
    emailMode: emailResult.delivered ? 'smtp' : 'dev_fallback',
    ...(env.NODE_ENV !== 'production' && emailResult.devFallback ? { devOtp: otp } : {})
  };
}

export async function resendVerificationOTP({ email }) {
  const user = await User.findOne({ email }).select('+otpHash +otpExpiresAt');
  if (!user) {
    throw new AppError('Account not found', 404);
  }
  if (user.isVerified) {
    return { message: 'Email is already verified', alreadyVerified: true };
  }

  const otp = generateOTP();
  user.otpHash = hashToken(otp);
  user.otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  const emailResult = await sendOTPEmail(user.email, user.name, otp);
  return {
    message: emailResult.delivered
      ? 'A new OTP has been sent to your email.'
      : 'OTP regenerated (SMTP not configured; showing dev OTP).',
    emailSent: Boolean(emailResult.delivered),
    emailMode: emailResult.delivered ? 'smtp' : 'dev_fallback',
    ...(env.NODE_ENV !== 'production' && emailResult.devFallback ? { devOtp: otp } : {})
  };
}

export async function verifyEmailOTP({ email, otp }) {
  const user = await User.findOne({ email }).select('+otpHash +otpExpiresAt');
  if (!user) {
    throw new AppError('Account not found', 404);
  }
  if (user.isVerified) {
    return { message: 'Email already verified' };
  }
  if (!user.otpHash || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
    throw new AppError('OTP has expired. Please request a new one.', 400);
  }
  if (hashToken(otp) !== user.otpHash) {
    throw new AppError('Invalid OTP', 400);
  }

  user.isVerified = true;
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  await user.save();

  return { message: 'Email verified successfully' };
}

export async function loginUser({ email, password }, meta = {}) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }
  if (!user.isActive) {
    throw new AppError('Account is suspended. Contact administrator.', 403);
  }
  if (!user.isVerified) {
    throw new AppError('Please verify your email before logging in', 403);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  user.lastSeen = new Date();
  await user.save();

  const tokens = await issueSessionTokens(user, meta);
  const safeUser = await getAuthenticatedUser(user._id);

  return { user: safeUser, ...tokens };
}

export async function rotateRefreshToken(rawRefreshToken, meta = {}) {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token missing', 401);
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await RefreshToken.findOne({ tokenHash });

  if (!stored) {
    throw new AppError('Session not found', 401);
  }

  if (stored.isRevoked) {
    // Reuse detection: revoke all active tokens for this user
    await RefreshToken.updateMany({ userId: stored.userId }, { isRevoked: true });
    throw new AppError('Refresh token reuse detected. Please log in again.', 401);
  }

  if (stored.expiresAt < new Date()) {
    throw new AppError('Refresh token expired', 401);
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new AppError('User account unavailable', 401);
  }

  const nextTokens = await issueSessionTokens(user, meta);
  stored.isRevoked = true;
  stored.replacedByTokenHash = hashToken(nextTokens.refreshToken);
  await stored.save();

  return nextTokens;
}

export async function logoutUser(rawRefreshToken) {
  if (rawRefreshToken) {
    await RefreshToken.updateOne({ tokenHash: hashToken(rawRefreshToken) }, { isRevoked: true });
  }
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email });
  if (!user) {
    return { message: 'If an account exists, a reset link has been sent.' };
  }

  const rawToken = generateRandomToken(32);
  user.resetTokenHash = hashToken(rawToken);
  user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  const emailResult = await sendPasswordResetEmail(user.email, user.name, rawToken);
  return {
    message: 'If an account exists, a reset link has been sent.',
    ...(env.NODE_ENV !== 'production' && emailResult.devFallback ? { devResetToken: rawToken } : {})
  };
}

export async function resetPassword({ email, token, newPassword }) {
  const user = await User.findOne({ email }).select('+resetTokenHash +resetTokenExpiresAt');
  if (!user || !user.resetTokenHash || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
    throw new AppError('Invalid or expired reset token', 400);
  }
  if (hashToken(token) !== user.resetTokenHash) {
    throw new AppError('Invalid or expired reset token', 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  await user.save();

  await RefreshToken.updateMany({ userId: user._id }, { isRevoked: true });
  return { message: 'Password reset successfully' };
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError('User not found', 404);

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new AppError('Current password is incorrect', 400);

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  return { message: 'Password updated successfully' };
}

export async function getAuthenticatedUser(userId) {
  const user = await User.findById(userId).select('-passwordHash').lean();
  if (!user) throw new AppError('User not found', 404);

  let profile = null;
  if (user.role === 'student') {
    profile = await StudentProfile.findOne({ userId: user._id })
      .populate('standardId', 'name level')
      .populate('assignedTutorId', 'name email profileImage lastSeen')
      .lean();
  } else if (user.role === 'tutor') {
    profile = await TutorProfile.findOne({ userId: user._id })
      .populate('subjects', 'name')
      .populate('assignedStandards', 'name level')
      .lean();
  }

  return { ...user, profile };
}
