import bcrypt from 'bcryptjs';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { getPagination, buildPaginationMeta } from '../utils/pagination.js';
import {
  Chapter,
  CommunityPost,
  Exam,
  LearningResource,
  Lecture,
  Question,
  Report,
  Standard,
  StudentProfile,
  StudySession,
  Subject,
  TutorAssignment,
  TutorProfile,
  User
} from '../models/index.js';

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [totalStudents, totalTutors, totalSubjects, totalLectures, totalExams, activeSessions, pendingReports] =
    await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'tutor' }),
      Subject.countDocuments(),
      Lecture.countDocuments(),
      Exam.countDocuments(),
      StudySession.countDocuments({ status: { $in: ['upcoming', 'live'] } }),
      Report.countDocuments({ status: 'pending' })
    ]);

  res.status(200).json({
    success: true,
    data: {
      totalStudents,
      totalTutors,
      totalSubjects,
      totalLectures,
      totalExams,
      activeSessions,
      pendingReports
    }
  });
});

export const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter)
  ]);

  res.status(200).json({
    success: true,
    data: users,
    pagination: buildPaginationMeta({ page, limit, total })
  });
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId);
  if (!user) throw new AppError('User not found', 404);
  user.isActive = !user.isActive;
  await user.save();
  res.status(200).json({ success: true, data: { _id: user._id, isActive: user.isActive } });
});

export const createTutor = asyncHandler(async (req, res) => {
  const { name, email, mobile, password, qualification, experience, subjects = [], assignedStandards = [] } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new AppError('Email already registered', 409);

  const passwordHash = await bcrypt.hash(password || 'Tutor@123456', 12);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    mobile: mobile || '',
    passwordHash,
    role: 'tutor',
    isVerified: true,
    isActive: true
  });

  const profile = await TutorProfile.create({
    userId: user._id,
    qualification: qualification || '',
    experience: experience || '',
    subjects,
    assignedStandards,
    isApproved: true
  });

  res.status(201).json({ success: true, data: { user, profile } });
});

export const assignTutorToStudent = asyncHandler(async (req, res) => {
  const { tutorId, studentId } = req.body;
  const [tutor, student] = await Promise.all([
    User.findOne({ _id: tutorId, role: 'tutor' }),
    User.findOne({ _id: studentId, role: 'student' })
  ]);
  if (!tutor || !student) throw new AppError('Valid tutor and student are required', 404);

  await TutorAssignment.updateMany({ studentId, isActive: true }, { isActive: false });
  const assignment = await TutorAssignment.create({
    tutorId,
    studentId,
    assignedBy: req.user._id,
    isActive: true
  });

  await StudentProfile.updateOne({ userId: studentId }, { assignedTutorId: tutorId });

  res.status(200).json({ success: true, message: 'Tutor assigned successfully', data: assignment });
});

export const createStandard = asyncHandler(async (req, res) => {
  const std = await Standard.create(req.body);
  res.status(201).json({ success: true, data: std });
});

export const createSubject = asyncHandler(async (req, res) => {
  const subj = await Subject.create(req.body);
  res.status(201).json({ success: true, data: subj });
});

export const createChapter = asyncHandler(async (req, res) => {
  const ch = await Chapter.create(req.body);
  res.status(201).json({ success: true, data: ch });
});

export const createLecture = asyncHandler(async (req, res) => {
  const lec = await Lecture.create(req.body);
  res.status(201).json({ success: true, data: lec });
});

export const createResource = asyncHandler(async (req, res) => {
  const resource = await LearningResource.create(req.body);
  res.status(201).json({ success: true, data: resource });
});

export const createQuestion = asyncHandler(async (req, res) => {
  const q = await Question.create({ ...req.body, createdBy: req.user._id });
  res.status(201).json({ success: true, data: q });
});

export const importQuestionsCSV = asyncHandler(async (req, res) => {
  const { standardId, subjectId, chapterId, csvText } = req.body;
  if (!csvText) throw new AppError('csvText is required', 400);

  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rows = lines.slice(1); // skip header: questionText,questionType,options(|),correctAnswer,difficulty,marks,explanation
  const docs = [];

  for (const line of rows) {
    const [questionText, questionType = 'mcq', optionsRaw = '', correctAnswer = '', difficulty = 'medium', marksRaw = '1', explanation = ''] =
      line.split(',').map((s) => s.trim());
    if (!questionText) continue;
    docs.push({
      standardId,
      subjectId,
      chapterId,
      questionText,
      questionType,
      options: optionsRaw ? optionsRaw.split('|').map((o) => o.trim()) : [],
      correctAnswer: questionType === 'msq' ? correctAnswer.split('|').map((o) => o.trim()) : correctAnswer,
      difficulty,
      marks: Number(marksRaw) || 1,
      explanation,
      createdBy: req.user._id
    });
  }

  const inserted = await Question.insertMany(docs);
  res.status(201).json({ success: true, message: `Imported ${inserted.length} questions`, data: inserted });
});

export const getReports = asyncHandler(async (_req, res) => {
  const reports = await Report.find()
    .populate('reporterId', 'name email')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.status(200).json({ success: true, data: reports });
});

export const resolveReport = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const report = await Report.findByIdAndUpdate(
    req.params.id,
    { status, reviewedBy: req.user._id },
    { new: true }
  );
  if (!report) throw new AppError('Report not found', 404);
  if (status === 'action_taken' && report.targetType === 'post') {
    await CommunityPost.updateOne({ _id: report.targetId }, { status: 'hidden' });
  }
  res.status(200).json({ success: true, data: report });
});
