import mongoose from 'mongoose';

const communityPostSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    standardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Standard', required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, maxlength: 5000 },
    attachments: [{ type: String }],
    tags: [{ type: String, trim: true }],
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    acceptedCommentId: { type: mongoose.Schema.Types.ObjectId, ref: 'CommunityComment', default: null },
    aiRequested: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'hidden', 'removed'], default: 'active', index: true }
  },
  { timestamps: true }
);

communityPostSchema.index({ standardId: 1, subjectId: 1, createdAt: -1 });
communityPostSchema.index({ title: 'text', content: 'text', tags: 'text' });

export const CommunityPost = mongoose.model('CommunityPost', communityPostSchema);
