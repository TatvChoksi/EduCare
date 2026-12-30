import mongoose from 'mongoose';

const examAttemptSchema = new mongoose.Schema(
  {
    examId: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    score: { type: Number, default: 0 },
    totalMarks: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    incorrectCount: { type: Number, default: 0 },
    unattemptedCount: { type: Number, default: 0 },
    startTime: { type: Date, default: Date.now },
    endTime: { type: Date, default: null },
    status: { type: String, enum: ['in_progress', 'submitted', 'auto_submitted'], default: 'in_progress' },
    cameraAccommodation: { type: Boolean, default: false },
    proctoringEvents: [
      {
        type: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        details: { type: String, default: '' }
      }
    ]
  },
  { timestamps: true }
);

examAttemptSchema.index({ studentId: 1, examId: 1 });
examAttemptSchema.index({ examId: 1, status: 1 });

export const ExamAttempt = mongoose.model('ExamAttempt', examAttemptSchema);
