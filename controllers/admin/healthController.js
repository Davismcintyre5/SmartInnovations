const os = require('node:os');
const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const env = require('../../config/env');
const { cacheClient } = require('../../config/redis');
const cloudinary = require('../../config/cloudinary');
const { getSiteContext } = require('../../utils/siteContext');

const ping = (req, res) => {
  res.status(200).json({
    ok: true,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};

async function checkDatabase() {
  const started = Date.now();
  const state = mongoose.connection.readyState;
  const stateMap = { 0: 'down', 1: 'up', 2: 'connecting', 3: 'disconnecting' };
  const status = stateMap[state] || 'unknown';

  const out = {
    status,
    type: 'MongoDB',
    host: mongoose.connection.host || '',
    database: mongoose.connection.name || '',
    pingMs: null,
    collections: null,
    documents: null,
  };

  if (state !== 1) return out;

  try {
    await mongoose.connection.db.admin().ping();
    out.pingMs = Date.now() - started;

    const collections = await mongoose.connection.db.listCollections().toArray();
    out.collections = collections.length;

    let total = 0;
    for (const c of collections) {
      try {
        total += await mongoose.connection.db.collection(c.name).estimatedDocumentCount();
      } catch {}
    }
    out.documents = total;
  } catch (err) {
    out.status = 'down';
    out.error = err.message;
  }

  return out;
}

async function checkRedis() {
  if (!env.REDIS_ENABLED) return { status: 'skip', enabled: false, host: '', memoryUsed: null };
  if (!cacheClient) return { status: 'down', enabled: true, host: '', memoryUsed: null };

  const host = (() => {
    try {
      const u = new URL(env.REDIS_URL);
      return u.host;
    } catch {
      return '';
    }
  })();

  try {
    const started = Date.now();
    await cacheClient.ping();
    const pingMs = Date.now() - started;

    let memoryUsed = null;
    try {
      const info = await cacheClient.info('memory');
      const match = /used_memory_human:([^\r\n]+)/.exec(info);
      if (match) memoryUsed = match[1].trim();
    } catch {}

    return { status: 'up', enabled: true, host, pingMs, memoryUsed };
  } catch (err) {
    return { status: 'down', enabled: true, host, memoryUsed: null, error: err.message };
  }
}

function checkCloudinary() {
  const configured = !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
  return {
    status: configured ? 'configured' : 'missing',
    cloud: env.CLOUDINARY_CLOUD_NAME || '',
    folder: 'rvnp',
    apiKeySet: !!env.CLOUDINARY_API_KEY,
    sdk: cloudinary ? 'v2' : 'not-loaded',
  };
}

function checkHdmBridge() {
  const configured = !!(env.HDM_API_KEY && env.HDM_API_URL);
  return {
    status: configured ? 'configured' : 'missing',
    fromEmail: env.HDM_FROM_EMAIL || '',
    fromName: env.HDM_FROM_NAME || '',
    smsEnabled: env.HDM_SMS_ENABLED,
    smsSender: env.HDM_SMS_SENDER,
    smsType: env.HDM_SMS_TYPE,
  };
}

function checkHdmAi() {
  const configured = !!env.HDMAI_API_KEY;
  return {
    status: configured ? 'configured' : 'missing',
    model: 'HDM Nova',
  };
}

function collectMetrics() {
  const mem = process.memoryUsage();
  const cpuList = os.cpus();
  const load = os.loadavg();

  return {
    node: process.version,
    platform: os.platform(),
    platformFull: `${os.type()} ${os.release()}`,
    arch: process.arch,
    hostname: os.hostname(),
    pid: process.pid,
    env: env.NODE_ENV,
    startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    uptimeHuman: formatUptime(process.uptime()),
    cpu: {
      cores: cpuList.length,
      model: cpuList[0]?.model?.trim() || '',
      loadAvg: load.map((v) => Number(v.toFixed(2))),
    },
    memory: {
      rssMb: roundMb(mem.rss),
      heapUsedMb: roundMb(mem.heapUsed),
      heapTotalMb: roundMb(mem.heapTotal),
      externalMb: roundMb(mem.external),
      freeSystemMb: roundMb(os.freemem()),
      totalSystemMb: roundMb(os.totalmem()),
    },
  };
}

function roundMb(bytes) {
  return Math.round(bytes / 1024 / 1024);
}

function formatUptime(seconds) {
  const s = Math.floor(seconds);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${s % 60}s`;
}

function collectCorsOrigins() {
  return [env.APP_URL].filter(Boolean);
}

const details = asyncHandler(async (req, res) => {
  const started = Date.now();

  const [db, redis, siteContext] = await Promise.all([
    checkDatabase(),
    checkRedis(),
    getSiteContext(),
  ]);
  const cloud = checkCloudinary();
  const hdmBridge = checkHdmBridge();
  const hdmAi = checkHdmAi();
  const metrics = collectMetrics();
  const cors = collectCorsOrigins();

  const services = [db.status, redis.status, cloud.status, hdmBridge.status, hdmAi.status];
  const up = services.filter((s) => s === 'up' || s === 'configured').length;
  const total = services.length;

  const degraded =
    db.status !== 'up' ||
    (redis.enabled && redis.status !== 'up') ||
    cloud.status === 'missing' ||
    hdmBridge.status === 'missing' ||
    hdmAi.status === 'missing';

  const payload = {
    status: degraded ? 'degraded' : 'healthy',
    overall: { up, total },
    timestamp: new Date().toISOString(),
    checkedInMs: Date.now() - started,
    version: {
      name: 'rvnp-innovation-hub-server',
      version: process.env.npm_package_version || '1.0.0',
      env: env.NODE_ENV,
      node: process.version,
    },
    server: {
      status: 'up',
      url: env.API_URL,
      env: env.NODE_ENV,
      node: process.version,
      version: process.env.npm_package_version || '1.0.0',
      hostname: metrics.hostname,
      platform: metrics.platform,
      platformFull: metrics.platformFull,
      arch: metrics.arch,
      pid: metrics.pid,
      uptimeSeconds: metrics.uptimeSeconds,
      uptimeHuman: metrics.uptimeHuman,
      startedAt: metrics.startedAt,
      cpu: metrics.cpu,
      memory: metrics.memory,
    },
    database: db,
    redis,
    cloudinary: cloud,
    hdmBridge,
    hdmai: hdmAi,
    cors,
    events: null,
    config: {
      siteName: siteContext.siteName,
      appUrl: env.APP_URL,
      adminUrl: env.ADMIN_URL,
      maintenanceMode: env.MAINTENANCE_MODE,
      publicMaintenanceMode: siteContext.publicMaintenanceMode,
      portalMaintenanceMode: siteContext.portalMaintenanceMode,
      rateLimit: {
        windowMs: env.RATE_LIMIT_WINDOW_MS,
        max: env.RATE_LIMIT_MAX,
        authMax: env.AUTH_RATE_LIMIT_MAX,
      },
      keepAlive: {
        enabled: env.KEEP_ALIVE_ENABLED,
        verbose: env.KEEP_ALIVE_VERBOSE,
      },
    },
    counts: null,
  };

  try {
    const userCount = await mongoose.connection.db.collection('users').countDocuments();
    const innovationCount = await mongoose.connection.db.collection('innovations').countDocuments();
    const ideaCount = await mongoose.connection.db.collection('ideas').countDocuments();
    const conversationCount = await mongoose.connection.db.collection('conversations').countDocuments();
    const messageCount = await mongoose.connection.db.collection('messages').countDocuments();
    const backupCount = await mongoose.connection.db.collection('backups').countDocuments();

    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const messages24h = await mongoose.connection.db
      .collection('messages')
      .countDocuments({ createdAt: { $gte: dayAgo } });

    payload.counts = {
      users: userCount,
      innovations: innovationCount,
      ideas: ideaCount,
      conversations: conversationCount,
      messages: messageCount,
      messages24h,
      backups: backupCount,
    };
  } catch (err) {
    payload.counts = { error: err.message };
  }

  return apiResponse.success(res, payload);
});

module.exports = { ping, details };