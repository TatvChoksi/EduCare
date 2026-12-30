import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookies, setAuthCookies } from '../utils/token.js';
import * as authService from '../services/auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const data = await authService.registerStudent(req.body);
  res.status(201).json({
    success: true,
    message: 'Registration successful. Please verify your email with the OTP sent.',
    data
  });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const data = await authService.verifyEmailOTP(req.body);
  res.status(200).json({ success: true, message: data.message });
});

export const resendOtp = asyncHandler(async (req, res) => {
  const data = await authService.resendVerificationOTP(req.body);
  res.status(200).json({ success: true, message: data.message, data });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken, csrfToken } = await authService.loginUser(req.body, {
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip
  });

  setAuthCookies(res, accessToken, refreshToken, csrfToken);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data: { user, accessToken }
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefresh = req.cookies?.refreshToken;
  const { accessToken, refreshToken, csrfToken } = await authService.rotateRefreshToken(rawRefresh, {
    userAgent: req.headers['user-agent'] || '',
    ip: req.ip
  });

  setAuthCookies(res, accessToken, refreshToken, csrfToken);

  res.status(200).json({
    success: true,
    data: { accessToken }
  });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.cookies?.refreshToken);
  clearAuthCookies(res);
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.requestPasswordReset(req.body.email);
  res.status(200).json({ success: true, ...data });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const data = await authService.resetPassword(req.body);
  res.status(200).json({ success: true, ...data });
});

export const changePassword = asyncHandler(async (req, res) => {
  const data = await authService.changePassword(req.user._id, req.body);
  res.status(200).json({ success: true, ...data });
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getAuthenticatedUser(req.user._id);
  res.status(200).json({ success: true, data: { user } });
});
