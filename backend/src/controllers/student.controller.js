import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import {
  DoubtThread,
  Enrollment,
  ExamAttempt,
  StudentProfile,
  StudyActivity,
  StudyGoal,
  StudySession,
  Subject,
  User,
  UserAchievement
} from '../models/index.js';

export const getStudentProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-passwordHash').lean();
  const profile = await StudentProfile.findOne({ userId: req.user._id })
    .populate('standardId', 'name level')
    .populate('assignedTutorId', 'name email profileImage lastSeen')
    .lean();

  const achievements = await UserAchievement.find({ userId: req.user._id })
    .populate('achievementId')
    .lean();

  res.status(200).json({ success: true, data: { user, profile, achievements } });
});

export const updateStudentProfile = asyncHandler(async (req, res) => {
  const { name, mobile, profileImage, bio, standardId } = req.body;

  const userUpdates = {};
  if (name) userUpdates.name = name;
  if (mobile !== undefined) userUpdates.mobile = mobile;
  if (profileImage !== undefined) userUpdates.profileImage = profileImage;

  const user = await User.findByIdAndUpdate(req.user._id, userUpdates, { new: true }).select('-passwordHash').lean();

  const profileUpdates = {};
  if (bio !== undefined) profileUpdates.bio = bio;
  if (standardId) profileUpdates.standardId = standardId;

  const profile = await StudentProfile.findOneAndUpdate(
    { userId: req.user._id },
    profileUpdates,
    { new: true }
  )
    .populate('standardId', 'name level')
    .populate('assignedTutorId', 'name email profileImage lastSeen')
    .lean();

  res.status(200).json({ success: true, data: { user, profile } });
});

export const getStudentDashboard = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ userId: req.user._id })
    .populate('standardId', 'name level')
    .populate('assignedTutorId', 'name email profileImage lastSeen')
    .lean();

  if (!profile) throw new AppError('Student profile not found', 404);

  const [subjects, upcomingSessions, recentExams, pendingDoubts, goals, activities] = await Promise.all([
    Subject.find({ standardId: profile.standardId?._id, isPublished: true }).lean(),
    StudySession.find({
      standardId: profile.standardId?._id,
      status: { $in: ['upcoming', 'live'] }
    })
      .populate('tutorId', 'name')
      .populate('subjectId', 'name')
      .sort({ scheduledAt: 1 })
      .limit(5)
      .lean(),
    ExamAttempt.find({ studentId: req.user._id, status: { $ne: 'in_progress' } })
      .populate('examId', 'title examType')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    DoubtThread.countDocuments({ studentId: req.user._id, status: { $in: ['new', 'pending'] } }),
    StudyGoal.find({ studentId: req.user._id, status: 'active' }).sort({ createdAt: -1 }).limit(4).lean(),
    StudyActivity.find({ studentId: req.user._id }).sort({ date: -1 }).limit(14).lean()
  ]);

  res.status(200).json({
    success: true,
    data: {
      profile,
      subjects,
      upcomingSessions,
      recentExams,
      pendingDoubtsCount: pendingDoubts,
      goals,
      activities: activities.reverse()
    }
  });
});

export const getStudentProgress = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
  const enrollment = await Enrollment.findOne({ studentId: req.user._id, standardId: profile?.standardId }).lean();
  const activities = await StudyActivity.find({ studentId: req.user._id }).sort({ date: -1 }).limit(30).lean();
  res.status(200).json({ success: true, data: { profile, enrollment, activities: activities.reverse() } });
});

export const getAssignedTutor = asyncHandler(async (req, res) => {
  const profile = await StudentProfile.findOne({ userId: req.user._id })
    .populate('assignedTutorId', 'name email mobile profileImage lastSeen')
    .lean();
  res.status(200).json({ success: true, data: profile?.assignedTutorId || null });
});

export const getStudyHistory = asyncHandler(async (req, res) => {
  const activities = await StudyActivity.find({ studentId: req.user._id }).sort({ date: -1 }).limit(60).lean();
  res.status(200).json({ success: true, data: activities });
});

export const getGoals = asyncHandler(async (req, res) => {
  const goals = await StudyGoal.find({ studentId: req.user._id }).sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, data: goals });
});

export const createGoal = asyncHandler(async (req, res) => {
  const { title, goalType, metric, targetValue, endDate } = req.body;
  const goal = await StudyGoal.create({
    studentId: req.user._id,
    title,
    goalType,
    metric: metric || 'hours',
    targetValue,
    endDate: endDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  });
  res.status(201).json({ success: true, data: goal });
});

export const updateGoal = asyncHandler(async (req, res) => {
  const goal = await StudyGoal.findOne({ _id: req.params.id, studentId: req.user._id });
  if (!goal) throw new AppError('Goal not found', 404);

  if (req.body.currentValue !== undefined) {
    goal.currentValue = req.body.currentValue;
    if (goal.currentValue >= goal.targetValue) goal.status = 'completed';
  }
  if (req.body.status) goal.status = req.body.status;
  if (req.body.title) goal.title = req.body.title;

  await goal.save();
  res.status(200).json({ success: true, data: goal });
});

export const deleteGoal = asyncHandler(async (req, res) => {
  const deleted = await StudyGoal.findOneAndDelete({ _id: req.params.id, studentId: req.user._id });
  if (!deleted) throw new AppError('Goal not found', 404);
  res.status(200).json({ success: true, message: 'Goal deleted' });
});
