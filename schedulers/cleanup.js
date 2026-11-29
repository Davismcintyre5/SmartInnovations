const cron = require('node-cron');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const PasswordResetToken = require('../models/PasswordResetToken');
const EmailVerificationToken = require('../models/EmailVerificationToken');
const logger = require('../utils/logger');
const env = require('../config/env');

const PENDING_TTL_DAYS = Number(process.env.PENDING_USER_TTL_DAYS || 30);

let task = null;

async function run() {
  const started = Date.now();
  const now = new Date();

  try {
    const cutoff = new Date(now.getTime() - PENDING_TTL_DAYS * 24 * 60 * 60 * 1000);
    const inactivated = await User.updateMany(
      { status: 'pending', createdAt: { $lt: cutoff } },
      { $set: { status: 'inactive' } }
    );

    const resetTokens = await PasswordResetToken.deleteMany({ expiresAt: { $lt: now } });
    const verifyTokens = await EmailVerificationToken.deleteMany({ expiresAt: { $lt: now } });
    const refreshTokens = await RefreshToken.deleteMany({
      $or: [{ expiresAt: { $lt: now } }, { revokedAt: { $ne: null } }],
    });

    logger.info(
      `[cleanup] pending->inactive ${inactivated.modifiedCount} · reset ${resetTokens.deletedCount} · verify ${verifyTokens.deletedCount} · refresh ${refreshTokens.deletedCount} · ${Date.now() - started}ms`
    );
  } catch (err) {
    logger.error('[cleanup] failed', { err: err.message });
  }
}

function start() {
  if (env.NODE_ENV === 'test') return false;
  task = cron.schedule('0 3 * * *', run, { timezone: 'Africa/Nairobi' });
  logger.info('[cleanup] started (daily 03:00 Africa/Nairobi)');
  return true;
}

function stop() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { name: 'cleanup', start, stop, run };