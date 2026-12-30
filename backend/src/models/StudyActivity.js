import mongoose from 'mongoose';

const studyActivitySchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    minutesSpent: { type: Number, default: 0 },
    lecturesWatched: { type: Number, default: 0 },
    chaptersCompleted: { type: Number, default: 0 },
    testsAttempted: { type: Number, default: 0 }
  },
  { timestamps: true }
);

studyActivitySchema.index({ studentId: 1, date: 1 }, { unique: true });

export const StudyActivity = mongoose.model('StudyActivity', studyActivitySchema);
