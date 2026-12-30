import { AppError } from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function verifyCsrf(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  // Only enforce CSRF when authenticated via cookies (not pure Bearer token clients/tests)
  const hasAuthCookie = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);
  if (!hasAuthCookie) return next();

  // Auth entry points that establish cookies (login/register/verify-email) are exempt before cookie exists
  if (req.path.startsWith('/api/auth/login') || req.path.startsWith('/api/auth/register') || req.path.startsWith('/api/auth/verify-email') || req.path.startsWith('/api/auth/forgot-password') || req.path.startsWith('/api/auth/reset-password')) {
    return next();
  }

  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers['x-csrf-token'];

  if (cookieToken && headerToken && cookieToken === headerToken) {
    return next();
  }

  // Allow if no csrfToken cookie was issued yet (e.g. legacy test client) ONLY in test mode
  if (process.env.NODE_ENV === 'test' && !cookieToken) {
    return next();
  }

  return next(new AppError('Invalid or missing CSRF token', 403));
}
