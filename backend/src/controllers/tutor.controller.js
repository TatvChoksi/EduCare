import crypto from 'crypto';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import {
  DoubtThread,
  ExamAttempt,
  StudentProfile,
  StudyActivity,
  StudyGoal,
  StudySession,
  TutorAssignment,
  TutorProfile,
  User
} from '../models/index.js';
import { createNotification } from '../services/notification.service.js';

export const getTutorDashboard = asyncHandler(async (req, res) => {
  const [assignments, profile, pendingDoubts, upcomingSessions] = await Promise.all([
    TutorAssignment.find({ tutorId: req.user._id, isActive: true }).select('studentId').lean(),
    TutorProfile.findOne({ userId: req.user._id }).populate('subjects', 'name').populate('assignedStandards', 'name').lean(),
    DoubtThread.countDocuments({ tutorId: req.user._id, status: { $in: ['new', 'pending'] } }),
    StudySession.find({ tutorId: req.user._id, status: { $in: ['upcoming', 'live'] } })
      .populate('subjectId', 'name')
      .populate('standardId', 'name')
      .sort({ scheduledAt: 1 })
      .limit(5)
      .lean()
  ]);

  const studentIds = assignments.map((a) => a.studentId);
  const studentProfiles = await StudentProfile.find({ userId: { $in: studentIds } })
    .populate('userId', 'name email profileImage lastSeen')
    .populate('standardId', 'name')
    .lean();

  const onlineUsers = req.app.get('onlineUsers') || new Set();
  const onlineCount = studentIds.filter((id) => onlineUsers.has(String(id))).length;
  const lowPerformingCount = studentProfiles.filter((p) => (p.studyStats?.averageTestScore || 0) < 50).length;

  res.status(200).json({
    success: true,
    data: {
      profile,
      totalAssignedStudents: studentIds.length,
      onlineStudentsCount: onlineCount,
      pendingDoubtsCount: pendingDoubts,
      lowPerformingCount,
      upcomingSessions,
      students: studentProfiles.map((sp) => ({
        ...sp,
        isOnline: onlineUsers.has(String(sp.userId?._id))
      }))
    }
  });
});

export const getAssignedStudents = asyncHandler(async (req, res) => {
  const assignments = await TutorAssignment.find({ tutorId: req.user._id, isActive: true }).select('studentId').lean();
  const studentIds = assignments.map((a) => a.studentId);
  const onlineUsers = req.app.get('onlineUsers') || new Set();

  const profiles = await StudentProfile.find({ userId: { $in: studentIds } })
    .populate('userId', 'name email mobile profileImage lastSeen')
    .populate('standardId', 'name level')
    .lean();

  const data = profiles.map((p) => ({
    ...p,
    isOnline: onlineUsers.has(String(p.userId?._id))
  }));

  res.status(200).json({ success: true, data });
});

export const getAssignedStudentDetail = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const [user, profile, doubts, examAttempts, goals, activities] = await Promise.all([
    User.findById(studentId).select('-passwordHash').lean(),
    StudentProfile.findOne({ userId: studentId }).populate('standardId', 'name level').lean(),
    DoubtThread.find({ studentId, tutorId: req.user._id }).populate('subjectId', 'name').sort({ createdAt: -1 }).lean(),
    ExamAttempt.find({ studentId }).populate('examId', 'title').sort({ createdAt: -1 }).limit(10).lean(),
    StudyGoal.find({ studentId }).sort({ createdAt: -1 }).lean(),
    StudyActivity.find({ studentId }).sort({ date: -1 }).limit(14).lean()
  ]);

  if (!user) throw new AppError('Student not found', 404);
  res.status(200).json({ success: true, data: { user, profile, doubts, examAttempts, goals, activities } });
});

export const getTutorDoubts = asyncHandler(async (req, res) => {
  const filter = { tutorId: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.subjectId) filter.subjectId = req.query.subjectId;

  const doubts = await DoubtThread.find(filter)
    .populate('studentId', 'name email profileImage')
    .populate('subjectId', 'name')
    .populate('chapterId', 'title')
    .populate('lectureId', 'title')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: doubts });
});

export const replyToDoubt = asyncHandler(async (req, res) => {
  const { text, status = 'answered' } = req.body;
  const doubt = await DoubtThread.findOne({ _id: req.params.id, tutorId: req.user._id });
  if (!doubt) throw new AppError('Doubt thread not found or not assigned to you', 404);

  if (text?.trim()) {
    doubt.tutorResponse = {
      text: text.trim(),
      attachments: req.body.attachments || [],
      repliedAt: new Date()
    };
    doubt.followUps.push({ role: 'tutor', content: text.trim() });
  }
  doubt.status = status;
  await doubt.save();

  await createNotification(req.app, {
    recipientId: doubt.studentId,
    senderId: req.user._id,
    type: 'doubt_reply',
    title: 'Course Captain Replied',
    message: `${req.user.name} answered your doubt.`,
    relatedEntityId: doubt._id
  });

  res.status(200).json({ success: true, data: doubt });
});

export const getTutorSessions = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'tutor' ? { tutorId: req.user._id } : {};
  const sessions = await StudySession.find(filter)
    .populate('standardId', 'name')
    .populate('subjectId', 'name')
    .populate('chapterId', 'title')
    .populate('tutorId', 'name')
    .sort({ scheduledAt: -1 })
    .lean();
  res.status(200).json({ success: true, data: sessions });
});

export const createSession = asyncHandler(async (req, res) => {
  const { standardId, subjectId, chapterId = null, title, description, scheduledAt, durationMinutes = 60, assignedStudentIds = [], meetingLink = '' } = req.body;
  if (!standardId || !subjectId || !title || !scheduledAt) {
    throw new AppError('Standard, subject, title, and scheduled time are required', 400);
  }

  let targetStudents = assignedStudentIds;
  if (!targetStudents.length) {
    const assignments = await TutorAssignment.find({ tutorId: req.user._id, isActive: true }).select('studentId').lean();
    targetStudents = assignments.map((a) => a.studentId);
  }

  const roomCode = `edunova-${crypto.randomBytes(4).toString('hex')}`;
  const session = await StudySession.create({
    tutorId: req.user._id,
    standardId,
    subjectId,
    chapterId,
    title,
    description: description || '',
    scheduledAt,
    durationMinutes,
    assignedStudentIds: targetStudents,
    meetingLink,
    roomCode
  });

  await Promise.all(
    targetStudents.map((sid) =>
      createNotification(req.app, {
        recipientId: sid,
        senderId: req.user._id,
        type: 'live_lecture',
        title: 'New Live Lecture Scheduled',
        message: `${title} on ${new Date(scheduledAt).toLocaleString()}`,
        relatedEntityId: session._id
      })
    )
  );

  res.status(201).json({ success: true, data: session });
});

export const updateSession = asyncHandler(async (req, res) => {
  const session = await StudySession.findOne({ _id: req.params.id, tutorId: req.user._id });
  if (!session) throw new AppError('Session not found', 404);

  const allowed = ['title', 'description', 'scheduledAt', 'durationMinutes', 'status', 'meetingLink', 'recordingUrl'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) session[key] = req.body[key];
  }
  await session.save();
  res.status(200).json({ success: true, data: session });
});

export const deleteSession = asyncHandler(async (req, res) => {
  const session = await StudySession.findOne({ _id: req.params.id, tutorId: req.user._id });
  if (!session) throw new AppError('Session not found', 404);
  session.status = 'cancelled';
  await session.save();
  res.status(200).json({ success: true, message: 'Session cancelled', data: session });
});
