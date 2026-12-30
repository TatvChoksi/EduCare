import mongoose from 'mongoose';

const communityCommentSchema = new mongoose.Schema(
  {
    postId: { type: mongoose.Schema.Types.ObjectId, ref: 'CommunityPost', required: true, index: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    isAI: { type: Boolean, default: false },
    content: { type: String, required: true, maxlength: 3000 },
    parentCommentId: { type: mongoose.Schema.Types.ObjectId, ref: 'CommunityComment', default: null },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['active', 'hidden', 'removed'], default: 'active' }
  },
  { timestamps: true }
);

communityCommentSchema.index({ postId: 1, createdAt: 1 });

export const CommunityComment = mongoose.model('CommunityComment', communityCommentSchema);
