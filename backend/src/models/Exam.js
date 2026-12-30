import mongoose from 'mongoose';

const examSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    examType: { type: String, enum: ['chapter', 'subject', 'custom', 'official'], default: 'chapter' },
    standardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    chapterIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Chapter' }],
    duration: { type: Number, required: true, min: 5 }, // minutes
    totalMarks: { type: Number, required: true, min: 1 },
    negativeMarking: { type: Boolean, default: false },
    questionConfiguration: { type: mongoose.Schema.Types.Mixed, default: {} },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
    isProctored: { type: Boolean, default: false },
    releaseAnswersAfterSubmit: { type: Boolean, default: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true }
);

examSchema.index({ standardId: 1, subjectId: 1, examType: 1 });

export const Exam = mongoose.model('Exam', examSchema);
