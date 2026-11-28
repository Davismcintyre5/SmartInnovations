const keepAlive = require('./keepAlive');
const cleanup = require('./cleanup');
const backup = require('./backup');
const logger = require('../utils/logger');

const jobs = [keepAlive, cleanup, backup];

function startSchedulers() {
  const started = [];
  for (const job of jobs) {
    try {
      const ok = job.start();
      if (ok) started.push(job.name);
    } catch (err) {
      logger.error(`scheduler ${job.name} failed to start`, { err: err.message });
    }
  }
  logger.info(`Schedulers started: ${started.join(', ') || 'none'}`);
}

function stopSchedulers() {
  for (const job of jobs) {
    try {
      job.stop();
    } catch (err) {
      logger.error(`scheduler ${job.name} failed to stop`, { err: err.message });
    }
  }
  logger.info('Schedulers stopped');
}

module.exports = { startSchedulers, stopSchedulers };