const env = require('../config/env');

function ts() {
  return new Date().toISOString();
}

function log(level, msg, meta) {
  const base = { level, time: ts(), msg };
  if (meta !== undefined) base.meta = meta;

  if (env.NODE_ENV === 'production') {
    process.stdout.write(JSON.stringify(base) + '\n');
  } else {
    const suffix = meta !== undefined ? ' ' + JSON.stringify(meta) : '';
    process.stdout.write(`[${base.time}] ${level.toUpperCase()} ${msg}${suffix}\n`);
  }
}

module.exports = {
  info: (msg, meta) => log('info', msg, meta),
  warn: (msg, meta) => log('warn', msg, meta),
  error: (msg, meta) => log('error', msg, meta),
  debug: (msg, meta) => {
    if (env.NODE_ENV !== 'production') log('debug', msg, meta);
  },
};