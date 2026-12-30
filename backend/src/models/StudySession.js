import mongoose from 'mongoose';

const studySessionSchema = new mongoose.Schema(
  {
    tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    standardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    scheduledAt: { type: Date, required: true, index: true },
    durationMinutes: { type: Number, required: true, min: 15, max: 300 },
    assignedStudentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    meetingLink: { type: String, default: '' },
    roomCode: { type: String, required: true, unique: true },
    recordingUrl: { type: String, default: '' },
    status: { type: String, enum: ['upcoming', 'live', 'completed', 'cancelled'], default: 'upcoming', index: true },
    attendees: [
      {
        studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        joinedAt: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

studySessionSchema.index({ tutorId: 1, scheduledAt: 1 });

export const StudySession = mongoose.model('StudySession', studySessionSchema);
