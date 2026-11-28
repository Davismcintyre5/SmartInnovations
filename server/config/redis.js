const Redis = require('ioredis');
const env = require('./env');
const logger = require('../utils/logger');

let pubClient = null;
let subClient = null;
let cacheClient = null;

function attachHandlers(client, label) {
  client.on('connect', () => logger.info(`Redis ${label} connected`));
  client.on('error', (err) => logger.error(`Redis ${label} error`, { err: err.message }));
}

if (env.REDIS_ENABLED) {
  const opts = { maxRetriesPerRequest: 3 };
  pubClient = new Redis(env.REDIS_URL, opts);
  subClient = new Redis(env.REDIS_URL, opts);
  cacheClient = new Redis(env.REDIS_URL, opts);

  attachHandlers(pubClient, 'pub');
  attachHandlers(subClient, 'sub');
  attachHandlers(cacheClient, 'cache');
} else {
  logger.info('Redis disabled');
}

async function connectRedis() {
  if (!env.REDIS_ENABLED) return null;
  await pubClient.ping();
  await subClient.ping();
  await cacheClient.ping();
  return { pubClient, subClient, cacheClient };
}

async function disconnectRedis() {
  if (!env.REDIS_ENABLED) return;
  await Promise.allSettled([
    pubClient.quit(),
    subClient.quit(),
    cacheClient.quit(),
  ]);
  logger.info('Redis connections closed');
}

module.exports = { pubClient, subClient, cacheClient, connectRedis, disconnectRedis };