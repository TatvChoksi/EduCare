import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import {
  Achievement,
  Exam,
  ExamAnswer,
  ExamAttempt,
  Question,
  StudentProfile,
  StudyActivity,
  UserAchievement
} from '../models/index.js';

function sanitizeQuestionsForStudent(questions) {
  return questions.map((q) => ({
    _id: q._id,
    chapterId: q.chapterId,
    questionText: q.questionText,
    questionType: q.questionType,
    options: q.options,
    difficulty: q.difficulty,
    marks: q.marks,
    negativeMarks: q.negativeMarks
  }));
}

function isAnswerCorrect(question, selected) {
  if (selected === null || selected === undefined || selected === '') return false;
  if (question.questionType === 'msq') {
    const expected = Array.isArray(question.correctAnswer)
      ? question.correctAnswer.map(String).sort()
      : [String(question.correctAnswer)];
    const given = Array.isArray(selected) ? selected.map(String).sort() : [String(selected)];
    return expected.length === given.length && expected.every((v, i) => v === given[i]);
  }
  return String(selected).trim().toLowerCase() === String(question.correctAnswer).trim().toLowerCase();
}

export const getExams = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'student') {
    const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
    if (profile) filter.standardId = profile.standardId;
  }
  if (req.query.subjectId) filter.subjectId = req.query.subjectId;
  if (req.query.examType) filter.examType = req.query.examType;

  const exams = await Exam.find(filter)
    .populate('subjectId', 'name')
    .populate('standardId', 'name')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: exams });
});

export const getExamById = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id)
    .populate('subjectId', 'name')
    .populate('standardId', 'name')
    .populate('questionIds')
    .lean();
  if (!exam) throw new AppError('Exam not found', 404);

  res.status(200).json({
    success: true,
    data: {
      ...exam,
      questions: sanitizeQuestionsForStudent(exam.questionIds || [])
    }
  });
});

export const createCustomExam = asyncHandler(async (req, res) => {
  const {
    title,
    standardId,
    subjectId,
    chapterIds = [],
    difficulties = [],
    questionTypes = [],
    questionCount = 10,
    duration = 30,
    negativeMarking = false,
    isProctored = false
  } = req.body;

  if (!subjectId) throw new AppError('Subject is required', 400);

  let resolvedStandardId = standardId;
  if (!resolvedStandardId && req.user.role === 'student') {
    const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
    resolvedStandardId = profile?.standardId;
  }

  const query = { subjectId };
  if (resolvedStandardId) query.standardId = resolvedStandardId;
  if (chapterIds.length) query.chapterId = { $in: chapterIds };
  if (difficulties.length) query.difficulty = { $in: difficulties };
  if (questionTypes.length) query.questionType = { $in: questionTypes };

  const pool = await Question.find(query).lean();
  if (!pool.length) {
    throw new AppError('No questions matched your selected filters', 400);
  }

  // Shuffle without duplicates
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(questionCount, shuffled.length));
  const totalMarks = selected.reduce((sum, q) => sum + (q.marks || 1), 0);

  const exam = await Exam.create({
    title: title?.trim() || 'Custom Practice Test',
    examType: 'custom',
    standardId: resolvedStandardId,
    subjectId,
    chapterIds,
    duration,
    totalMarks,
    negativeMarking,
    questionConfiguration: { difficulties, questionTypes, questionCount },
    questionIds: selected.map((q) => q._id),
    isProctored,
    releaseAnswersAfterSubmit: true,
    createdBy: req.user._id
  });

  res.status(201).json({ success: true, data: exam });
});

export const startExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id).populate('questionIds').lean();
  if (!exam) throw new AppError('Exam not found', 404);

  const attempt = await ExamAttempt.create({
    examId: exam._id,
    studentId: req.user._id,
    totalMarks: exam.totalMarks,
    cameraAccommodation: Boolean(req.body.cameraAccommodation),
    status: 'in_progress'
  });

  res.status(201).json({
    success: true,
    data: {
      attempt,
      exam: {
        _id: exam._id,
        title: exam.title,
        duration: exam.duration,
        totalMarks: exam.totalMarks,
        negativeMarking: exam.negativeMarking,
        isProctored: exam.isProctored
      },
      questions: sanitizeQuestionsForStudent(exam.questionIds || [])
    }
  });
});

export const logProctoringEvent = asyncHandler(async (req, res) => {
  const { attemptId, type, details = '' } = req.body;
  const attempt = await ExamAttempt.findOne({ _id: attemptId, studentId: req.user._id });
  if (!attempt) throw new AppError('Attempt not found', 404);

  attempt.proctoringEvents.push({ type, details, timestamp: new Date() });
  await attempt.save();
  res.status(200).json({ success: true, message: 'Proctoring event recorded' });
});

export const submitExam = asyncHandler(async (req, res) => {
  const { attemptId, answers = [], autoSubmitted = false } = req.body;
  const attempt = await ExamAttempt.findOne({ _id: attemptId, studentId: req.user._id });
  if (!attempt) throw new AppError('Exam attempt not found', 404);
  if (attempt.status !== 'in_progress') throw new AppError('Exam already submitted', 400);

  const exam = await Exam.findById(attempt.examId).populate('questionIds').lean();
  const questionMap = new Map((exam.questionIds || []).map((q) => [String(q._id), q]));

  let score = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const answerDocs = [];
  const answerMap = new Map(answers.map((a) => [String(a.questionId), a]));

  for (const [qId, q] of questionMap.entries()) {
    const given = answerMap.get(qId);
    const selected = given?.selectedAnswer;
    const isEmpty =
      selected === null ||
      selected === undefined ||
      selected === '' ||
      (Array.isArray(selected) && selected.length === 0);

    let isCorrect = false;
    let marksAwarded = 0;

    if (isEmpty) {
      unattemptedCount += 1;
    } else if (isAnswerCorrect(q, selected)) {
      isCorrect = true;
      marksAwarded = q.marks || 1;
      score += marksAwarded;
      correctCount += 1;
    } else {
      incorrectCount += 1;
      if (exam.negativeMarking) {
        marksAwarded = -(q.negativeMarks || 0);
        score += marksAwarded;
      }
    }

    answerDocs.push({
      attemptId: attempt._id,
      questionId: q._id,
      selectedAnswer: selected ?? null,
      isMarkedForReview: Boolean(given?.isMarkedForReview),
      isCorrect,
      marksAwarded,
      timeSpentSeconds: given?.timeSpentSeconds || 0
    });
  }

  await ExamAnswer.insertMany(answerDocs);

  score = Math.max(0, Math.round(score * 100) / 100);
  const percentage = exam.totalMarks > 0 ? Math.round((score / exam.totalMarks) * 100) : 0;

  attempt.score = score;
  attempt.percentage = percentage;
  attempt.correctCount = correctCount;
  attempt.incorrectCount = incorrectCount;
  attempt.unattemptedCount = unattemptedCount;
  attempt.endTime = new Date();
  attempt.status = autoSubmitted ? 'auto_submitted' : 'submitted';
  await attempt.save();

  // Update student stats & XP
  const prevAttempts = await ExamAttempt.find({ studentId: req.user._id, status: { $ne: 'in_progress' } }).lean();
  const avgScore = prevAttempts.length
    ? Math.round(prevAttempts.reduce((s, a) => s + a.percentage, 0) / prevAttempts.length)
    : percentage;

  await StudentProfile.updateOne(
    { userId: req.user._id },
    {
      $set: {
        'studyStats.totalTestsAttempted': prevAttempts.length,
        'studyStats.averageTestScore': avgScore
      },
      $inc: { totalXP: Math.max(10, Math.round(percentage / 2)) }
    }
  );

  const todayStr = new Date().toISOString().slice(0, 10);
  await StudyActivity.updateOne(
    { studentId: req.user._id, date: todayStr },
    { $inc: { testsAttempted: 1 } },
    { upsert: true }
  );

  if (percentage >= 80) {
    const ach = await Achievement.findOne({ code: 'QUIZ_MASTER' }).lean();
    if (ach) {
      await UserAchievement.updateOne(
        { userId: req.user._id, achievementId: ach._id },
        { $setOnInsert: { unlockedAt: new Date() } },
        { upsert: true }
      );
    }
  }

  res.status(200).json({ success: true, data: attempt });
});

export const getExamResult = asyncHandler(async (req, res) => {
  const attempt = await ExamAttempt.findOne({
    examId: req.params.id,
    studentId: req.user._id,
    status: { $ne: 'in_progress' }
  })
    .sort({ createdAt: -1 })
    .lean();

  if (!attempt) throw new AppError('No submitted attempt found for this exam', 404);

  const exam = await Exam.findById(req.params.id).populate('subjectId', 'name').lean();
  const answers = await ExamAnswer.find({ attemptId: attempt._id })
    .populate('questionId')
    .lean();

  res.status(200).json({
    success: true,
    data: {
      attempt,
      exam,
      answers: exam.releaseAnswersAfterSubmit
        ? answers
        : answers.map((a) => ({ ...a, questionId: { ...a.questionId, correctAnswer: undefined, explanation: undefined } }))
    }
  });
});

export const getExamHistory = asyncHandler(async (req, res) => {
  const attempts = await ExamAttempt.find({ studentId: req.user._id, status: { $ne: 'in_progress' } })
    .populate({ path: 'examId', select: 'title examType duration totalMarks subjectId', populate: { path: 'subjectId', select: 'name' } })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: attempts });
});
