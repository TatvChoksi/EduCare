import { verifyAccessToken } from '../utils/token.js';
import { User } from '../models/User.js';

function parseCookies(cookieHeader = '') {
  return cookieHeader.split(';').reduce((acc, part) => {
    const [k, ...v] = part.trim().split('=');
    if (k) acc[k] = decodeURIComponent(v.join('='));
    return acc;
  }, {});
}

export function registerSocketHandlers(io, app) {
  const onlineUsers = new Set();
  app.set('onlineUsers', onlineUsers);

  io.use(async (socket, next) => {
    try {
      const rawCookies = socket.handshake.headers?.cookie || '';
      const parsedCookies = rawCookies ? parseCookies(rawCookies) : {};
      const token = socket.handshake.auth?.token || parsedCookies.accessToken;

      if (!token) return next(new Error('Authentication required'));

      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.sub).select('name role isActive').lean();
      if (!user || !user.isActive) return next(new Error('Account unavailable'));

      socket.user = { _id: String(user._id), name: user.name, role: user.role };
      next();
    } catch {
      next(new Error('Invalid socket authentication'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id;
    onlineUsers.add(userId);
    socket.join(`user:${userId}`);
    io.emit('presence:update', { userId, online: true });

    socket.on('chat:join', (conversationId) => {
      if (conversationId) socket.join(`chat:${conversationId}`);
    });

    socket.on('chat:typing', ({ conversationId, isTyping }) => {
      if (conversationId) {
        socket.to(`chat:${conversationId}`).emit('chat:typing', {
          userId,
          name: socket.user.name,
          isTyping: Boolean(isTyping)
        });
      }
    });

    // Live classroom WebRTC signaling
    socket.on('session:join', ({ roomCode }) => {
      if (!roomCode) return;
      socket.join(`session:${roomCode}`);
      socket.to(`session:${roomCode}`).emit('session:peer-joined', {
        socketId: socket.id,
        userId,
        name: socket.user.name,
        role: socket.user.role
      });
    });

    socket.on('webrtc:signal', ({ roomCode, targetSocketId, signal }) => {
      if (targetSocketId) {
        io.to(targetSocketId).emit('webrtc:signal', {
          fromSocketId: socket.id,
          userId,
          name: socket.user.name,
          signal
        });
      } else if (roomCode) {
        socket.to(`session:${roomCode}`).emit('webrtc:signal', {
          fromSocketId: socket.id,
          userId,
          name: socket.user.name,
          signal
        });
      }
    });

    socket.on('disconnect', async () => {
      onlineUsers.delete(userId);
      await User.updateOne({ _id: userId }, { lastSeen: new Date() });
      io.emit('presence:update', { userId, online: false, lastSeen: new Date().toISOString() });
    });
  });
}
