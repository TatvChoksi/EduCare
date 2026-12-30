import mongoose from 'mongoose';

const competitionParticipantSchema = new mongoose.Schema(
  {
    competitionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Competition', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    displayName: { type: String, required: true },
    isBot: { type: Boolean, default: false },
    score: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    timeTakenMs: { type: Number, default: 0 },
    xpEarned: { type: Number, default: 0 },
    rank: { type: Number, default: null }
  },
  { timestamps: true }
);

competitionParticipantSchema.index({ competitionId: 1, score: -1 });

export const CompetitionParticipant = mongoose.model('CompetitionParticipant', competitionParticipantSchema);
