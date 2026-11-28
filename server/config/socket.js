const { Server } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');
const env = require('./env');
const { pubClient, subClient } = require('./redis');
const { verifyAccessToken } = require('../utils/jwt');
const logger = require('../utils/logger');

async function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.APP_URL, credentials: true },
  });

  if (env.REDIS_ENABLED && pubClient && subClient) {
    io.adapter(createAdapter(pubClient, subClient));
    logger.info('Socket.IO using Redis adapter');
  } else {
    logger.warn('Socket.IO using in-memory adapter');
  }

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error('No socket token'));
      const payload = verifyAccessToken(token);
      socket.userId = payload.id;
      next();
    } catch (err) {
      next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
    logger.debug(`Socket connected: ${socket.userId}`);

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.userId}`);
    });
  });

  return io;
}

function notifyUser(io, userId, event, data) {
  io.to(`user:${userId}`).emit(event, data);
}

module.exports = { initSocket, notifyUser };