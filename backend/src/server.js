import http from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { corsOptions } from './config/cors.js';
import { registerSocketHandlers } from './sockets/index.js';

const server = http.createServer(app);

const io = new Server(server, {
  cors: corsOptions
});

app.set('io', io);
registerSocketHandlers(io, app);

async function startServer() {
  await connectDB();
  server.listen(env.PORT, () => {
    console.log(`Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

process.on('SIGINT', async () => {
  await disconnectDB();
  server.close(() => process.exit(0));
});
