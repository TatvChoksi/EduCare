import mongoose from 'mongoose';

const studyGoalSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    goalType: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
    metric: { type: String, enum: ['hours', 'chapters', 'lectures', 'score'], default: 'hours' },
    targetValue: { type: Number, required: true, min: 1 },
    currentValue: { type: Number, default: 0 },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, required: true },
    status: { type: String, enum: ['active', 'completed', 'expired'], default: 'active', index: true }
  },
  { timestamps: true }
);

studyGoalSchema.index({ studentId: 1, status: 1 });

export const StudyGoal = mongoose.model('StudyGoal', studyGoalSchema);
