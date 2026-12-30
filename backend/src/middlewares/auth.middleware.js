import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/token.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  let token = req.cookies?.accessToken;
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new AppError('Authentication required', 401);
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw new AppError('Invalid or expired access token', 401);
  }

  const user = await User.findById(decoded.sub).select('-passwordHash');
  if (!user) {
    throw new AppError('User account no longer exists', 401);
  }
  if (!user.isActive) {
    throw new AppError('Account is suspended. Contact administrator.', 403);
  }

  req.user = user;
  next();
});
