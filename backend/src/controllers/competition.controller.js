import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { Competition, CompetitionParticipant, Question, StudentProfile } from '../models/index.js';
import { generateBotAnswerForQuestion } from '../services/ai.service.js';

export const createCompetitionMatch = asyncHandler(async (req, res) => {
  const { subjectId, chapterId = null, difficulty = 'medium', questionCount = 5, mode = 'ai_bot' } = req.body;
  if (!subjectId) throw new AppError('Subject is required', 400);

  const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
  const standardId = req.body.standardId || profile?.standardId;

  const query = { subjectId };
  if (standardId) query.standardId = standardId;
  if (chapterId) query.chapterId = chapterId;

  let pool = await Question.find({ ...query, difficulty }).lean();
  if (pool.length < 3) {
    pool = await Question.find(query).lean();
  }
  if (!pool.length) {
    throw new AppError('No questions available for this subject yet', 400);
  }

  const selected = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(questionCount, pool.length));

  const competition = await Competition.create({
    standardId,
    subjectId,
    chapterId,
    difficulty,
    questionCount: selected.length,
    questionIds: selected.map((q) => q._id),
    mode,
    status: 'active',
    startedAt: new Date()
  });

  await CompetitionParticipant.create({
    competitionId: competition._id,
    userId: req.user._id,
    displayName: req.user.name,
    isBot: false
  });

  if (mode === 'ai_bot') {
    await CompetitionParticipant.create({
      competitionId: competition._id,
      userId: null,
      displayName: 'EduNova AI Challenger',
      isBot: true
    });
  }

  const sanitizedQuestions = selected.map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    questionType: q.questionType,
    options: q.options,
    difficulty: q.difficulty,
    marks: q.marks
  }));

  res.status(201).json({
    success: true,
    data: { competition, questions: sanitizedQuestions }
  });
});

export const submitCompetition = asyncHandler(async (req, res) => {
  const { answers = [], timeTakenMs = 30000 } = req.body;
  const competition = await Competition.findById(req.params.id).populate('questionIds');
  if (!competition) throw new AppError('Competition not found', 404);

  const qMap = new Map(competition.questionIds.map((q) => [String(q._id), q]));
  let correctCount = 0;
  let score = 0;

  for (const ans of answers) {
    const q = qMap.get(String(ans.questionId));
    if (!q) continue;
    const ok = String(ans.selectedAnswer || '').trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase();
    if (ok) {
      correctCount += 1;
      score += 10;
    }
  }

  const xpEarned = 20 + correctCount * 15;
  await CompetitionParticipant.updateOne(
    { competitionId: competition._id, userId: req.user._id },
    { score, correctCount, timeTakenMs, xpEarned }
  );

  // If AI bot mode, run AI bot fairly on the same question set without peeking
  if (competition.mode === 'ai_bot') {
    let botCorrect = 0;
    for (const q of competition.questionIds) {
      const botAns = await generateBotAnswerForQuestion(q);
      if (String(botAns).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase()) {
        botCorrect += 1;
      }
    }
    await CompetitionParticipant.updateOne(
      { competitionId: competition._id, isBot: true },
      { score: botCorrect * 10, correctCount: botCorrect, timeTakenMs: Math.max(12000, timeTakenMs - 2000) }
    );
  }

  competition.status = 'completed';
  competition.endedAt = new Date();
  await competition.save();

  const participants = await CompetitionParticipant.find({ competitionId: competition._id })
    .sort({ score: -1, timeTakenMs: 1 });

  for (let i = 0; i < participants.length; i += 1) {
    participants[i].rank = i + 1;
    await participants[i].save();
  }

  await StudentProfile.updateOne({ userId: req.user._id }, { $inc: { totalXP: xpEarned } });

  res.status(200).json({ success: true, data: { competition, standings: participants } });
});

export const getLeaderboard = asyncHandler(async (_req, res) => {
  const leaders = await StudentProfile.find()
    .populate('userId', 'name profileImage')
    .populate('standardId', 'name')
    .sort({ totalXP: -1 })
    .limit(20)
    .lean();

  res.status(200).json({ success: true, data: leaders });
});
