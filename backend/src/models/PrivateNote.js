import mongoose from 'mongoose';

const privateNoteSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    standardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', default: null },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', default: null },
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
    lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', default: null },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, default: '' },
    videoTimestamp: { type: Number, default: null },
    isBookmarked: { type: Boolean, default: false },
    shareToken: { type: String, default: null }
  },
  { timestamps: true }
);

privateNoteSchema.index({ studentId: 1, chapterId: 1 });
privateNoteSchema.index({ studentId: 1, title: 'text', content: 'text' });

export const PrivateNote = mongoose.model('PrivateNote', privateNoteSchema);
