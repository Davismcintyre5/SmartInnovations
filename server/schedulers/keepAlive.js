const axios = require('axios');
const cron = require('node-cron');
const env = require('../config/env');
const logger = require('../utils/logger');

let task = null;

function target() {
  return `${env.API_URL.replace(/\/$/, '')}/health`;
}

async function ping() {
  try {
    const res = await axios.get(target(), { timeout: 10000 });
    if (env.KEEP_ALIVE_VERBOSE) logger.info(`[keepAlive] ${res.status} ${target()}`);
  } catch (err) {
    logger.warn(`[keepAlive] ping failed: ${err.message}`);
  }
}

function start() {
  if (!env.KEEP_ALIVE_ENABLED) {
    logger.info('[keepAlive] disabled');
    return false;
  }
  task = cron.schedule('*/14 * * * *', ping, { timezone: 'Africa/Nairobi' });
  logger.info('[keepAlive] started');
  return true;
}

function stop() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { name: 'keepAlive', start, stop };