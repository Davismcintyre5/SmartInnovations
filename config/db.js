const mongoose = require('mongoose');
const env = require('./env');
const logger = require('../utils/logger');

async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI, {
    autoIndex: env.NODE_ENV !== 'production',
  });

  const conn = mongoose.connection;

  conn.on('connected', () => logger.info('MongoDB connected'));
  conn.on('error', (err) => logger.error('MongoDB error', { err: err.message }));
  conn.on('disconnected', () => logger.warn('MongoDB disconnected'));

  return mongoose;
}

async function disconnectDB() {
  await mongoose.connection.close();
  logger.info('MongoDB connection closed');
}

module.exports = { connectDB, disconnectDB };