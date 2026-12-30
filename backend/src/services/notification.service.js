import { Notification } from '../models/Notification.js';

export async function createNotification(appOrIo, payload) {
  const notification = await Notification.create({
    recipientId: payload.recipientId,
    senderId: payload.senderId || null,
    type: payload.type || 'system',
    title: payload.title,
    message: payload.message,
    relatedEntityId: payload.relatedEntityId || null
  });

  const io = appOrIo?.get ? appOrIo.get('io') : appOrIo;
  if (io) {
    io.to(`user:${String(payload.recipientId)}`).emit('notification:new', notification);
  }

  return notification;
}
