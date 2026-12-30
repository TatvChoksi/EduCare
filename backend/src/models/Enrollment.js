import mongoose from 'mongoose';

const lectureProgressSchema = new mongoose.Schema(
  {
    lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true },
    watchedSeconds: { type: Number, default: 0 },
    completed: { type: Boolean, default: false },
    lastWatchedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const enrollmentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    standardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', required: true },
    enrolledAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['active', 'completed', 'suspended'], default: 'active' },
    completedLectures: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lecture' }],
    completedChapters: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chapter' }],
    favoriteLectures: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lecture' }],
    lectureProgress: [lectureProgressSchema]
  },
  { timestamps: true }
);

enrollmentSchema.index({ studentId: 1, standardId: 1 }, { unique: true });

export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
