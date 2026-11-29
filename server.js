require('./scripts/dnsSet');

const path = require('path');
const fs = require('fs');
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
const asyncHandler = require('./utils/asyncHandler');
const { getSiteContext } = require('./utils/siteContext');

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

function skipAuthPaths(req, res, next) {
  if (req.path.startsWith('/api/auth') || req.path.startsWith('/api/admin/auth')) {
    return next();
  }
  return apiLimiter(req, res, next);
}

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

  // ---- health / meta ----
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

  app.get('/api', asyncHandler(async (req, res) => {
    const { siteName } = await getSiteContext();
    res.status(200).json({
      success: true,
      data: {
        name: `${siteName} API`,
        version: '1.0.0',
        status: 'running',
        timestamp: new Date().toISOString(),
      },
    });
  }));

  // ---- API ----
  app.use(skipAuthPaths);
  app.use('/api', require('./routes'));

  // ---- SPA (client/dist) ----
  const clientDist = path.join(__dirname, 'client', 'dist');
  const indexHtml = path.join(clientDist, 'index.html');
  const hasClient =
    fs.existsSync(clientDist) && fs.existsSync(indexHtml);

  if (hasClient) {
    logger.info(`Serving client from ${clientDist}`);
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
    // SPA fallback — must be AFTER /api so it doesn't swallow API 404s
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(indexHtml);
    });
  } else {
    logger.warn(
      `client/dist not found (or missing index.html) — API-only mode. Expected: ${clientDist}`
    );
  }

  // ---- 404 + error handling ----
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