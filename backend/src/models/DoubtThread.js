import mongoose from 'mongoose';

const doubtThreadSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
    lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', default: null },
    question: { type: String, required: true, trim: true, maxlength: 3000 },
    AIResponse: {
      text: { type: String, default: '' },
      model: { type: String, default: '' },
      uncertain: { type: Boolean, default: false },
      rating: { type: Number, min: 1, max: 5, default: null },
      generatedAt: { type: Date, default: null }
    },
    followUps: [
      {
        role: { type: String, enum: ['student', 'ai', 'tutor'], required: true },
        content: { type: String, required: true },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    tutorResponse: {
      text: { type: String, default: '' },
      attachments: [{ type: String }],
      repliedAt: { type: Date, default: null }
    },
    tutorRequested: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['new', 'pending', 'answered', 'resolved'],
      default: 'new',
      index: true
    }
  },
  { timestamps: true }
);

doubtThreadSchema.index({ tutorId: 1, status: 1, createdAt: -1 });
doubtThreadSchema.index({ studentId: 1, createdAt: -1 });

export const DoubtThread = mongoose.model('DoubtThread', doubtThreadSchema);
