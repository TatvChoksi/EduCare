import mongoose from 'mongoose';

const studentProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    standardId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Standard',
      required: true,
      index: true
    },
    assignedTutorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    bio: {
      type: String,
      maxlength: 500,
      default: ''
    },
    studyStats: {
      totalStudyMinutes: { type: Number, default: 0 },
      completedLectures: { type: Number, default: 0 },
      completedChapters: { type: Number, default: 0 },
      totalTestsAttempted: { type: Number, default: 0 },
      averageTestScore: { type: Number, default: 0 }
    },
    currentStreak: {
      type: Number,
      default: 0
    },
    lastStudyDate: {
      type: Date,
      default: null
    },
    totalXP: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

export const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);
