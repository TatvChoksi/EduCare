import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { ChatConversation, ChatMessage, StudentProfile, TutorAssignment } from '../models/index.js';
import { createNotification } from '../services/notification.service.js';

export const getConversations = asyncHandler(async (req, res) => {
  const onlineUsers = req.app.get('onlineUsers') || new Set();

  if (req.user.role === 'student') {
    const profile = await StudentProfile.findOne({ userId: req.user._id }).lean();
    if (!profile?.assignedTutorId) {
      return res.status(200).json({ success: true, data: [] });
    }
    let conv = await ChatConversation.findOne({
      studentId: req.user._id,
      tutorId: profile.assignedTutorId
    })
      .populate('tutorId', 'name email profileImage lastSeen')
      .populate('studentId', 'name email profileImage lastSeen');

    if (!conv) {
      conv = await ChatConversation.create({
        studentId: req.user._id,
        tutorId: profile.assignedTutorId,
        participants: [req.user._id, profile.assignedTutorId]
      });
      conv = await conv.populate('tutorId', 'name email profileImage lastSeen');
    }

    const obj = conv.toObject();
    obj.peerOnline = onlineUsers.has(String(obj.tutorId?._id));
    return res.status(200).json({ success: true, data: [obj] });
  }

  if (req.user.role === 'tutor') {
    const assignments = await TutorAssignment.find({ tutorId: req.user._id, isActive: true }).select('studentId').lean();
    for (const a of assignments) {
      await ChatConversation.updateOne(
        { studentId: a.studentId, tutorId: req.user._id },
        { $setOnInsert: { participants: [a.studentId, req.user._id] } },
        { upsert: true }
      );
    }

    const convs = await ChatConversation.find({ tutorId: req.user._id })
      .populate('studentId', 'name email profileImage lastSeen')
      .populate('tutorId', 'name email profileImage lastSeen')
      .sort({ lastMessageAt: -1 })
      .lean();

    const data = convs.map((c) => ({
      ...c,
      peerOnline: onlineUsers.has(String(c.studentId?._id))
    }));
    return res.status(200).json({ success: true, data });
  }

  res.status(200).json({ success: true, data: [] });
});

export const getMessages = asyncHandler(async (req, res) => {
  const conv = await ChatConversation.findById(req.params.conversationId).lean();
  if (!conv) throw new AppError('Conversation not found', 404);

  const isParticipant = conv.participants.some((p) => String(p) === String(req.user._id));
  if (!isParticipant && req.user.role !== 'admin') throw new AppError('Forbidden', 403);

  const messages = await ChatMessage.find({ conversationId: conv._id })
    .populate('senderId', 'name role profileImage')
    .sort({ createdAt: 1 })
    .limit(200)
    .lean();

  // Reset unread count for reader
  const unreadField = req.user.role === 'student' ? 'unreadByStudent' : 'unreadByTutor';
  await ChatConversation.updateOne({ _id: conv._id }, { $set: { [unreadField]: 0 } });

  res.status(200).json({ success: true, data: messages });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { conversationId, text = '', attachments = [] } = req.body;
  if (!conversationId || (!text.trim() && !attachments.length)) {
    throw new AppError('Conversation and message content are required', 400);
  }

  const conv = await ChatConversation.findById(conversationId);
  if (!conv) throw new AppError('Conversation not found', 404);

  const isParticipant = conv.participants.some((p) => String(p) === String(req.user._id));
  if (!isParticipant) throw new AppError('Forbidden', 403);

  const msg = await ChatMessage.create({
    conversationId: conv._id,
    senderId: req.user._id,
    text: text.trim(),
    attachments,
    readBy: [req.user._id]
  });

  const recipientId = String(conv.studentId) === String(req.user._id) ? conv.tutorId : conv.studentId;
  const isSenderStudent = String(conv.studentId) === String(req.user._id);

  conv.lastMessage = text.trim() || 'Attachment';
  conv.lastMessageAt = new Date();
  if (isSenderStudent) conv.unreadByTutor += 1;
  else conv.unreadByStudent += 1;
  await conv.save();

  const populated = await msg.populate('senderId', 'name role profileImage');

  const io = req.app.get('io');
  if (io) {
    io.to(`chat:${String(conv._id)}`).emit('chat:message', populated);
    io.to(`user:${String(recipientId)}`).emit('chat:message', populated);
  }

  await createNotification(req.app, {
    recipientId,
    senderId: req.user._id,
    type: 'tutor_message',
    title: `New message from ${req.user.name}`,
    message: text.trim().slice(0, 80) || 'Sent an attachment',
    relatedEntityId: conv._id
  });

  res.status(201).json({ success: true, data: populated });
});
