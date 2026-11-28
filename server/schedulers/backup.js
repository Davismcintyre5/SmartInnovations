const cron = require('node-cron');
const AdminSettings = require('../models/AdminSettings');
const backupService = require('../services/backupService');
const logger = require('../utils/logger');

let task = null;
let running = false;

function matchesNow(cfg, now) {
  const minute = now.getMinutes();
  const hour = now.getHours();
  const day = now.getDate();
  const dow = now.getDay();

  switch (cfg.frequency) {
    case 'hourly':
      return minute === (cfg.minute || 0);
    case 'every6h':
      return hour % 6 === 0 && minute === (cfg.minute || 0);
    case 'daily':
      return hour === (cfg.hour ?? 3) && minute === (cfg.minute || 0);
    case 'weekly':
      return dow === (cfg.dayOfWeek ?? 1) && hour === (cfg.hour ?? 3) && minute === (cfg.minute || 0);
    case 'monthly':
      return day === (cfg.dayOfMonth ?? 1) && hour === (cfg.hour ?? 3) && minute === (cfg.minute || 0);
    default:
      return false;
  }
}

async function tick() {
  if (running) return;
  running = true;
  try {
    const now = new Date();
    const settings = await AdminSettings.find({ 'backup.enabled': true });

    for (const s of settings) {
      if (!matchesNow(s.backup, now)) continue;
      try {
        logger.info('scheduled backup starting', { admin: s.user.toString() });
        await backupService.runScheduledForAdmin(s);
      } catch (err) {
        logger.error('scheduled backup failed', { admin: s.user.toString(), err: err.message });
      }
    }
  } catch (err) {
    logger.error('backup scheduler tick failed', { err: err.message });
  } finally {
    running = false;
  }
}

function start() {
  task = cron.schedule('* * * * *', tick, { timezone: 'Africa/Nairobi' });
  logger.info('[backupScheduler] started (checks every minute)');
  return true;
}

function stop() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { name: 'backup', start, stop, tick };