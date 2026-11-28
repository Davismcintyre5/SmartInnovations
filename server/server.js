require('./scripts/dnsSet');

const http = require('http');
const express = require('express');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');

const env = require('./config/env');
const logger = require('./utils/logger');
const { connectDB, disconnectDB } = require('./config/db');
const { connectRedis, disconnectRedis } = require('./config/redis');
const { initSocket } = require('./config/socket');
const { startSchedulers, stopSchedulers } = require('./schedulers');

const requestId = require('./middleware/global/requestId');
const helmetMw = require('./middleware/global/helmet');
const corsMw = require('./middleware/global/cors');
const requestLogger = require('./middleware/global/requestLogger');
const botProtection = require('./middleware/global/botProtection');
const maintenance = require('./middleware/global/maintenance');
const { apiLimiter } = require('./middleware/global/rateLimiter');
const { notFound, errorHandler } = require('./middleware/global/errorHandler');

let httpServer = null;
let io = null;
let shuttingDown = false;

function buildApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(requestId);
  app.use(helmetMw);
  app.use(corsMw);
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(requestLogger);
  app.use(botProtection);
  app.use(maintenance);

  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      data: {
        name: 'RVNP Innovation Hub API',
        version: '1.0.0',
        status: 'running',
        docs: `${env.API_URL}/api`,
        health: `${env.API_URL}/health`,
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.get('/health', (req, res) => {
    const dbUp = mongoose.connection.readyState === 1;
    res.status(dbUp ? 200 : 503).json({
      success: dbUp,
      data: {
        status: dbUp ? 'ok' : 'degraded',
        db: dbUp ? 'up' : 'down',
        uptime: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.get('/api', (req, res) => {
    res.status(200).json({
      success: true,
      data: {
        name: 'RVNP Innovation Hub API',
        version: '1.0.0',
        status: 'running',
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use(apiLimiter);
  app.use('/api', require('./routes'));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

async function start() {
  logger.info(`Booting in ${env.NODE_ENV} mode`);

  await connectDB();
  await connectRedis();
  global.__mongooseConnection = mongoose.connection;

  const app = buildApp();
  httpServer = http.createServer(app);

  io = await initSocket(httpServer);
  app.set('io', io);
  global.__io = io;

  await new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(env.PORT, () => {
      httpServer.removeListener('error', reject);
      resolve();
    });
  });

  logger.info(`API listening on ${env.API_URL} (port ${env.PORT})`);

  startSchedulers();

  logger.info('Boot complete');
}

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.warn(`Received ${signal}, shutting down...`);

  const force = setTimeout(() => {
    logger.error('Forced exit after 15s');
    process.exit(1);
  }, 15000);
  force.unref();

  try {
    stopSchedulers();

    if (io) {
      await new Promise((resolve) => io.close(resolve));
      logger.info('Socket.IO closed');
    }

    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
      logger.info('HTTP server closed');
    }

    await disconnectRedis();
    await disconnectDB();

    clearTimeout(force);
    logger.info('Shutdown complete');
    process.exit(0);
  } catch (err) {
    logger.error('Shutdown error', { err: err.message });
    process.exit(1);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGUSR2', () => shutdown('SIGUSR2'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', {
    reason: reason && reason.message ? reason.message : String(reason),
  });
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { err: err.message });
  shutdown('uncaughtException');
});

start().catch((err) => {
  logger.error('Boot failed', { err: err.message });
  process.exit(1);
});