import mongoose from 'mongoose';

const learningResourceSchema = new mongoose.Schema(
  {
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true, index: true },
    lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', default: null },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ['note', 'pdf', 'important_q', 'practice_q'], required: true },
    fileUrl: { type: String, default: '' },
    content: { type: String, default: '' },
    isPublished: { type: Boolean, default: true }
  },
  { timestamps: true }
);

learningResourceSchema.index({ chapterId: 1, type: 1 });

export const LearningResource = mongoose.model('LearningResource', learningResourceSchema);
