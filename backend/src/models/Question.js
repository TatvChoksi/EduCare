import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    standardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true },
    questionText: { type: String, required: true, trim: true },
    questionType: {
      type: String,
      enum: ['mcq', 'msq', 'true_false', 'short_answer', 'numerical'],
      required: true
    },
    options: [{ type: String }],
    correctAnswer: { type: mongoose.Schema.Types.Mixed, required: true },
    explanation: { type: String, default: '' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    marks: { type: Number, default: 1, min: 0 },
    negativeMarks: { type: Number, default: 0, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true }
);

questionSchema.index({ standardId: 1, subjectId: 1, chapterId: 1, difficulty: 1 });

export const Question = mongoose.model('Question', questionSchema);
