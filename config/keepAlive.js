const axios = require('axios');
const env = require('./env');
const logger = require('../utils/logger');

let timer = null;

async function pingHealth() {
  const target = `${env.API_URL.replace(/\/$/, '')}/health`;
  const results = { health: 'fail', db: 'skip', redis: 'skip' };

  const checks = [];

  checks.push(
    axios.get(target, { timeout: 10000 })
      .then(() => { results.health = 'ok'; })
      .catch(() => { results.health = 'fail'; })
  );

  if (global.__mongooseConnection) {
    checks.push(
      global.__mongooseConnection.db.admin().ping()
        .then(() => { results.db = 'ok'; })
        .catch(() => { results.db = 'fail'; })
    );
  }

  if (env.REDIS_ENABLED) {
    const { cacheClient } = require('./redis');
    if (cacheClient) {
      checks.push(
        cacheClient.ping()
          .then(() => { results.redis = 'ok'; })
          .catch(() => { results.redis = 'fail'; })
      );
    }
  }

  await Promise.allSettled(checks);

  const summary = `health ${results.health} · db ${results.db} · redis ${results.redis}`;
  const failed = results.health !== 'ok' || results.db === 'fail' || results.redis === 'fail';

  if (env.KEEP_ALIVE_VERBOSE || failed) {
    if (failed) logger.warn(`[keep-alive] ${summary}`);
    else logger.info(`[keep-alive] ${summary}`);
  }
}

function startKeepAlive() {
  if (!env.KEEP_ALIVE_ENABLED) {
    logger.info('Keep-alive disabled');
    return null;
  }

  const firstDelay = 60 * 1000;
  const interval = 10 * 60 * 1000;

  const initial = setTimeout(() => {
    pingHealth();
    timer = setInterval(pingHealth, interval);
    timer.unref();
  }, firstDelay);
  initial.unref();
  timer = initial;

  logger.info('Keep-alive started');
  return timer;
}

function stopKeepAlive() {
  if (timer) {
    clearInterval(timer);
    clearTimeout(timer);
    timer = null;
    logger.info('Keep-alive stopped');
  }
}

module.exports = { startKeepAlive, stopKeepAlive };