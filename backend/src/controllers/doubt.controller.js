import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { Chapter, DoubtThread, Lecture, StudentProfile, Subject } from '../models/index.js';
import { generateEducationalAnswer, getAIStatus } from '../services/ai.service.js';
import { createNotification } from '../services/notification.service.js';

export const getStatus = asyncHandler(async (_req, res) => {
  res.status(200).json({ success: true, data: getAIStatus() });
});

export const regenerateAIAnswer = asyncHandler(async (req, res) => {
  const doubt = await DoubtThread.findOne({ _id: req.params.id, studentId: req.user._id });
  if (!doubt) throw new AppError('Doubt not found', 404);

  const profile = await StudentProfile.findOne({ userId: req.user._id }).populate('standardId', 'name').lean();
  const [subject, chapter, lecture] = await Promise.all([
    Subject.findById(doubt.subjectId).lean(),
    doubt.chapterId ? Chapter.findById(doubt.chapterId).lean() : null,
    doubt.lectureId ? Lecture.findById(doubt.lectureId).lean() : null
  ]);

  const aiResult = await generateEducationalAnswer({
    standardName: profile?.standardId?.name,
    subjectName: subject?.name,
    chapterTitle: chapter?.title,
    lectureTitle: lecture?.title,
    question: doubt.question
  });

  doubt.AIResponse = { ...aiResult, generatedAt: new Date(), rating: doubt.AIResponse?.rating ?? null };
  await doubt.save();

  res.status(200).json({ success: true, data: doubt });
});

export const createDoubt = asyncHandler(async (req, res) => {
  const { subjectId, chapterId = null, lectureId = null, question, askAI = true } = req.body;
  if (!subjectId || !question?.trim()) {
    throw new AppError('Subject and question are required', 400);
  }

  const profile = await StudentProfile.findOne({ userId: req.user._id }).populate('standardId', 'name').lean();
  const [subject, chapter, lecture] = await Promise.all([
    Subject.findById(subjectId).lean(),
    chapterId ? Chapter.findById(chapterId).lean() : null,
    lectureId ? Lecture.findById(lectureId).lean() : null
  ]);

  if (!subject) throw new AppError('Subject not found', 404);

  let aiData = null;
  if (askAI) {
    const aiResult = await generateEducationalAnswer({
      standardName: profile?.standardId?.name,
      subjectName: subject.name,
      chapterTitle: chapter?.title,
      lectureTitle: lecture?.title,
      question: question.trim()
    });
    aiData = { ...aiResult, generatedAt: new Date() };
  }

  const doubt = await DoubtThread.create({
    studentId: req.user._id,
    tutorId: profile?.assignedTutorId || null,
    subjectId,
    chapterId,
    lectureId,
    question: question.trim(),
    ...(aiData ? { AIResponse: aiData } : {}),
    status: profile?.assignedTutorId ? 'new' : 'pending'
  });

  if (profile?.assignedTutorId) {
    await createNotification(req.app, {
      recipientId: profile.assignedTutorId,
      senderId: req.user._id,
      type: 'doubt_reply',
      title: 'New Student Doubt',
      message: `${req.user.name} asked a doubt in ${subject.name}: "${question.slice(0, 80)}"`,
      relatedEntityId: doubt._id
    });
  }

  res.status(201).json({ success: true, data: doubt });
});

export const getMyDoubts = asyncHandler(async (req, res) => {
  const doubts = await DoubtThread.find({ studentId: req.user._id })
    .populate('subjectId', 'name')
    .populate('chapterId', 'title')
    .populate('lectureId', 'title')
    .populate('tutorId', 'name email')
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json({ success: true, data: doubts });
});

export const getDoubtById = asyncHandler(async (req, res) => {
  const doubt = await DoubtThread.findById(req.params.id)
    .populate('subjectId', 'name')
    .populate('chapterId', 'title')
    .populate('lectureId', 'title')
    .populate('studentId', 'name email')
    .populate('tutorId', 'name email')
    .lean();

  if (!doubt) throw new AppError('Doubt not found', 404);

  const isOwner = String(doubt.studentId?._id) === String(req.user._id);
  const isAssignedTutor = doubt.tutorId && String(doubt.tutorId._id) === String(req.user._id);
  if (!isOwner && !isAssignedTutor && req.user.role !== 'admin') {
    throw new AppError('Forbidden', 403);
  }

  res.status(200).json({ success: true, data: doubt });
});

export const replyOrFollowUpDoubt = asyncHandler(async (req, res) => {
  const { content, askAI = false, rating } = req.body;
  const doubt = await DoubtThread.findById(req.params.id);
  if (!doubt) throw new AppError('Doubt not found', 404);

  if (String(doubt.studentId) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('Forbidden', 403);
  }

  if (rating !== undefined) {
    doubt.AIResponse.rating = rating;
  }

  if (content?.trim()) {
    doubt.followUps.push({ role: 'student', content: content.trim() });
    if (askAI) {
      const subject = await Subject.findById(doubt.subjectId).lean();
      const chapter = doubt.chapterId ? await Chapter.findById(doubt.chapterId).lean() : null;
      const aiReply = await generateEducationalAnswer({
        subjectName: subject?.name,
        chapterTitle: chapter?.title,
        question: content.trim(),
        history: doubt.followUps
      });
      doubt.followUps.push({ role: 'ai', content: aiReply.text });
    }
  }

  await doubt.save();
  res.status(200).json({ success: true, data: doubt });
});

export const requestTutorAssistance = asyncHandler(async (req, res) => {
  const doubt = await DoubtThread.findOne({ _id: req.params.id, studentId: req.user._id });
  if (!doubt) throw new AppError('Doubt not found', 404);

  doubt.tutorRequested = true;
  doubt.status = 'pending';
  await doubt.save();

  if (doubt.tutorId) {
    await createNotification(req.app, {
      recipientId: doubt.tutorId,
      senderId: req.user._id,
      type: 'doubt_reply',
      title: 'Tutor Assistance Requested',
      message: `${req.user.name} requested your verified answer for a doubt.`,
      relatedEntityId: doubt._id
    });
  }

  res.status(200).json({ success: true, data: doubt });
});

export const askStandaloneAI = asyncHandler(async (req, res) => {
  const { subjectId, chapterId, lectureId, question } = req.body;
  if (!question?.trim()) throw new AppError('Question is required', 400);

  const [subject, chapter, lecture] = await Promise.all([
    subjectId ? Subject.findById(subjectId).lean() : null,
    chapterId ? Chapter.findById(chapterId).lean() : null,
    lectureId ? Lecture.findById(lectureId).lean() : null
  ]);

  const answer = await generateEducationalAnswer({
    subjectName: subject?.name || 'General',
    chapterTitle: chapter?.title || '',
    lectureTitle: lecture?.title || '',
    question: question.trim()
  });

  res.status(200).json({ success: true, data: { ...answer, isAI: true } });
});
