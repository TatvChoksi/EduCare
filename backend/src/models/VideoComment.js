import mongoose from 'mongoose';

const videoCommentSchema = new mongoose.Schema(
  {
    lectureId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lecture', required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    timestamp: { type: Number, default: null }, // video timestamp in seconds
    parentCommentId: { type: mongoose.Schema.Types.ObjectId, ref: 'VideoComment', default: null },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isResolved: { type: Boolean, default: false },
    isAI: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'hidden', 'deleted'], default: 'active' }
  },
  { timestamps: true }
);

videoCommentSchema.index({ lectureId: 1, createdAt: -1 });
videoCommentSchema.index({ parentCommentId: 1 });

export const VideoComment = mongoose.model('VideoComment', videoCommentSchema);
