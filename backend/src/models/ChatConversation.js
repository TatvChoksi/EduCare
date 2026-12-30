import mongoose from 'mongoose';

const chatConversationSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tutorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
    unreadByStudent: { type: Number, default: 0 },
    unreadByTutor: { type: Number, default: 0 }
  },
  { timestamps: true }
);

chatConversationSchema.index({ studentId: 1, tutorId: 1 }, { unique: true });

export const ChatConversation = mongoose.model('ChatConversation', chatConversationSchema);
