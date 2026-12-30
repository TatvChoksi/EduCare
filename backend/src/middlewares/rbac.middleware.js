import { TutorAssignment } from '../models/TutorAssignment.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    return next();
  };
}

export const requireAssignedTutorOrAdmin = asyncHandler(async (req, _res, next) => {
  if (req.user.role === 'admin') return next();
  if (req.user.role !== 'tutor') {
    throw new AppError('Forbidden', 403);
  }

  const studentId = req.params.studentId || req.body.studentId;
  if (!studentId) {
    throw new AppError('Student identifier is required', 400);
  }

  const assignment = await TutorAssignment.findOne({
    tutorId: req.user._id,
    studentId,
    isActive: true
  });

  if (!assignment) {
    throw new AppError('You are not assigned to this student', 403);
  }

  next();
});
