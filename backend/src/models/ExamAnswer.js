import mongoose from 'mongoose';

const examAnswerSchema = new mongoose.Schema(
  {
    attemptId: { type: mongoose.Schema.Types.ObjectId, ref: 'ExamAttempt', required: true },
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    selectedAnswer: { type: mongoose.Schema.Types.Mixed, default: null },
    isMarkedForReview: { type: Boolean, default: false },
    isCorrect: { type: Boolean, default: false },
    marksAwarded: { type: Number, default: 0 },
    timeSpentSeconds: { type: Number, default: 0 }
  },
  { timestamps: true }
);

examAnswerSchema.index({ attemptId: 1, questionId: 1 }, { unique: true });

export const ExamAnswer = mongoose.model('ExamAnswer', examAnswerSchema);
