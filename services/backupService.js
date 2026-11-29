const crypto = require('crypto');
const mongoose = require('mongoose');
const axios = require('axios');
const cloudinary = require('../config/cloudinary');
const Backup = require('../models/Backup');
const AdminSettings = require('../models/AdminSettings');
const User = require('../models/User');
const logger = require('../utils/logger');
const ApiError = require('../utils/apiError');
const emailService = require('./emailService');
const { getSiteContext } = require('../utils/siteContext');

const ALLOWED_COLLECTIONS = [
  'users',
  'usersettings',
  'fields',
  'innovations',
  'ideas',
  'collaborationrequests',
  'comments',
  'conversations',
  'messages',
  'notifications',
  'sitesettings',
  'legaldocuments',
  'legaloverrides',
  'backups',
  'adminsettings',
  'emailverificationtokens',
  'passwordresettokens',
  'refreshtokens',
];

const SENSITIVE_STRIP = {
  users: ['password', 'avatarPublicId'],
  refreshtokens: ['tokenHash'],
  passwordresettokens: ['tokenHash'],
  emailverificationtokens: ['tokenHash'],
};

function stripSensitive(collection, docs) {
  const keys = SENSITIVE_STRIP[collection];
  if (!keys || !keys.length) return docs;
  return docs.map((doc) => {
    const copy = { ...doc };
    for (const k of keys) delete copy[k];
    return copy;
  });
}

function normalizeCollectionName(name) {
  return String(name || '').trim().toLowerCase();
}

function resolveCollections(requested) {
  if (!Array.isArray(requested) || requested.length === 0) {
    return ALLOWED_COLLECTIONS.slice();
  }
  return requested.map(normalizeCollectionName).filter((c) => ALLOWED_COLLECTIONS.includes(c));
}

async function exportJson({ collections }) {
  const started = Date.now();
  const names = resolveCollections(collections);
  const payload = {
    version: 1,
    createdAt: new Date().toISOString(),
    collections: {},
    counts: {},
  };

  for (const name of names) {
    try {
      const raw = await mongoose.connection.db.collection(name).find({}).toArray();
      const cleaned = stripSensitive(name, raw);
      payload.collections[name] = cleaned;
      payload.counts[name] = cleaned.length;
    } catch (err) {
      payload.collections[name] = [];
      payload.counts[name] = 0;
      payload.errors = payload.errors || {};
      payload.errors[name] = err.message;
    }
  }

  payload.durationMs = Date.now() - started;
  return payload;
}

function uploadJsonToCloudinary(buffer, filename) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'rvnp/backups',
        resource_type: 'raw',
        public_id: filename.replace(/\.json$/, ''),
        format: 'json',
        overwrite: true,
      },
      (err, result) => {
        if (err) return reject(err);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          bytes: result.bytes || buffer.length,
        });
      }
    );
    stream.end(buffer);
  });
}

function downloadFromCloudinary(publicId) {
  return new Promise((resolve, reject) => {
    cloudinary.api.resource(publicId, { resource_type: 'raw' }, (err, result) => {
      if (err) return reject(err);
      resolve(result.secure_url);
    });
  });
}

async function runBackup({ adminId, collections, emailRecipients, emailOnCompletion }) {
  const started = Date.now();
  const filename = `backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;

  const doc = await Backup.create({
    filename,
    url: '',
    publicId: '',
    status: 'running',
    createdBy: adminId || null,
  });

  try {
    const payload = await exportJson({ collections, createdBy: adminId });
    const buffer = Buffer.from(JSON.stringify(payload));

    const uploaded = await uploadJsonToCloudinary(buffer, filename);

    doc.url = uploaded.url;
    doc.publicId = uploaded.publicId;
    doc.sizeBytes = uploaded.bytes;
    doc.collections = Object.keys(payload.collections);
    doc.counts = payload.counts;
    doc.status = 'completed';
    doc.durationMs = Date.now() - started;
    await doc.save();

    logger.info('backup completed', { filename, sizeBytes: uploaded.bytes });

    const shouldEmail =
      emailOnCompletion !== false &&
      Array.isArray(emailRecipients) &&
      emailRecipients.length > 0;

    if (shouldEmail) {
      try {
        await sendBackupEmail(doc, emailRecipients);
        doc.emailedTo = emailRecipients;
        await doc.save();
      } catch (err) {
        logger.warn('backup email failed', { err: err.message });
      }
    }

    return doc;
  } catch (err) {
    doc.status = 'failed';
    doc.error = err.message;
    doc.durationMs = Date.now() - started;
    await doc.save();
    logger.error('backup failed', { filename, err: err.message });
    throw err;
  }
}

async function sendBackupEmail(backup, recipients) {
  const ctx = await getSiteContext();
  const bodyHtml = `
    <p>Backup completed successfully.</p>
    <p><strong>File:</strong> ${backup.filename}<br/>
    <strong>Size:</strong> ${(backup.sizeBytes / 1024).toFixed(1)} KB<br/>
    <strong>Collections:</strong> ${backup.collections.length}<br/>
    <strong>Duration:</strong> ${backup.durationMs} ms</p>
    <p><a href="${backup.url}">Download backup</a></p>
  `;
  const tpl = await require('../templates/emailTemplates').raw({
    subject: `[${ctx.siteName}] Backup completed: ${backup.filename}`,
    title: 'Backup completed',
    bodyHtml,
    ctaText: 'Download backup',
    ctaUrl: backup.url,
  });
  for (const to of recipients) {
    try {
      await emailService.sendRaw({
        to,
        subject: tpl.subject,
        bodyHtml,
        text: `${backup.filename} (${backup.sizeBytes} bytes) - ${backup.url}`,
        title: tpl.title,
        ctaText: tpl.ctaText,
        ctaUrl: tpl.ctaUrl,
      });
    } catch (err) {
      logger.warn('backup email recipient failed', { to, err: err.message });
    }
  }
}

async function listBackups({ limit = 50, skip = 0 } = {}) {
  const [items, total] = await Promise.all([
    Backup.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    Backup.countDocuments(),
  ]);
  return { items, total };
}

async function downloadBackup(backupId) {
  const doc = await Backup.findById(backupId);
  if (!doc) throw ApiError.notFound('Backup not found');
  if (!doc.publicId) throw ApiError.badRequest('Backup has no file');
  const url = doc.url || (await downloadFromCloudinary(doc.publicId));
  return { url, filename: doc.filename };
}

async function streamBackup(backupId, res) {
  const doc = await Backup.findById(backupId);
  if (!doc) throw ApiError.notFound('Backup not found');
  if (!doc.publicId) throw ApiError.badRequest('Backup has no file');

  const url = doc.url || (await downloadFromCloudinary(doc.publicId));
  const upstream = await axios.get(url, { responseType: 'stream', timeout: 30000 });

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="${doc.filename}"`);
  if (doc.sizeBytes) res.setHeader('Content-Length', String(doc.sizeBytes));

  upstream.data.pipe(res);

  return new Promise((resolve, reject) => {
    upstream.data.on('end', resolve);
    upstream.data.on('error', reject);
  });
}

async function deleteBackup(backupId) {
  const doc = await Backup.findById(backupId);
  if (!doc) throw ApiError.notFound('Backup not found');

  if (doc.publicId) {
    try {
      await cloudinary.uploader.destroy(doc.publicId, { resource_type: 'raw' });
    } catch (err) {
      logger.warn('cloudinary delete backup failed', { publicId: doc.publicId, err: err.message });
    }
  }
  await Backup.findByIdAndDelete(backupId);
  return { deleted: true };
}

function validateRestorePayload(payload) {
  if (!payload || typeof payload !== 'object') throw ApiError.badRequest('Invalid JSON');
  if (!payload.collections || typeof payload.collections !== 'object') {
    throw ApiError.badRequest('Missing collections in backup file');
  }
  for (const name of Object.keys(payload.collections)) {
    if (!ALLOWED_COLLECTIONS.includes(name)) {
      throw ApiError.badRequest(`Collection not allowed in restore: ${name}`);
    }
    if (!Array.isArray(payload.collections[name])) {
      throw ApiError.badRequest(`Collection ${name} must be an array`);
    }
  }
}

async function restoreFromJson(payload, { wipe = false } = {}) {
  validateRestorePayload(payload);

  const report = {};
  for (const [name, docs] of Object.entries(payload.collections)) {
    if (wipe) {
      await mongoose.connection.db.collection(name).deleteMany({});
    }
    if (docs.length === 0) {
      report[name] = { inserted: 0, replaced: 0, skipped: 0 };
      continue;
    }
    const ops = docs.map((doc) => {
      const copy = { ...doc };
      if (!copy._id) copy._id = new mongoose.Types.ObjectId();
      return {
        replaceOne: {
          filter: { _id: copy._id },
          replacement: copy,
          upsert: true,
        },
      };
    });
    const res = await mongoose.connection.db.collection(name).bulkWrite(ops, { ordered: false });
    report[name] = {
      inserted: res.upsertedCount || 0,
      replaced: res.modifiedCount || 0,
      skipped: (res.matchedCount || 0) - (res.modifiedCount || 0),
    };
  }
  return report;
}

async function purgeOldBackups(keepLast) {
  if (!keepLast || keepLast < 1) return { deleted: 0 };
  const total = await Backup.countDocuments({ status: 'completed' });
  if (total <= keepLast) return { deleted: 0 };

  const old = await Backup.find({ status: 'completed' })
    .sort({ createdAt: -1 })
    .skip(keepLast)
    .select('_id publicId');

  let deleted = 0;
  for (const b of old) {
    if (b.publicId) {
      try {
        await cloudinary.uploader.destroy(b.publicId, { resource_type: 'raw' });
      } catch (err) {
        logger.warn('purge cloudinary delete failed', { publicId: b.publicId });
      }
    }
    await Backup.findByIdAndDelete(b._id);
    deleted += 1;
  }
  return { deleted };
}

async function runScheduledForAdmin(adminSettings) {
  const { user, backup } = adminSettings;
  if (!backup || !backup.enabled) return null;

  const admin = await User.findById(user).select('fullName email');
  const recipients = (backup.emailRecipients && backup.emailRecipients.length)
    ? backup.emailRecipients
    : (admin ? [admin.email] : []);

  const doc = await runBackup({
    adminId: user,
    collections: backup.collections,
    emailRecipients: recipients,
    emailOnCompletion: backup.emailOnCompletion,
  });

  if (backup.keepLast) {
    await purgeOldBackups(backup.keepLast);
  }
  return doc;
}

module.exports = {
  ALLOWED_COLLECTIONS,
  runBackup,
  listBackups,
  downloadBackup,
  streamBackup,
  deleteBackup,
  restoreFromJson,
  sendBackupEmail,
  purgeOldBackups,
  runScheduledForAdmin,
};