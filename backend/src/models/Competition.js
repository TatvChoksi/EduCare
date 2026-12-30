import mongoose from 'mongoose';

const competitionSchema = new mongoose.Schema(
  {
    standardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
    questionCount: { type: Number, default: 5, min: 3, max: 30 },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
    mode: { type: String, enum: ['pvp', 'ai_bot'], default: 'ai_bot' },
    status: { type: String, enum: ['waiting', 'active', 'completed'], default: 'waiting', index: true },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

competitionSchema.index({ status: 1, standardId: 1, subjectId: 1 });

export const Competition = mongoose.model('Competition', competitionSchema);
