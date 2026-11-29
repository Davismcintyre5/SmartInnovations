const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Backup = require('../../models/Backup');
const backupService = require('../../services/backupService');
const { getPagination, buildMeta } = require('../../utils/pagination');

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { items, total } = await backupService.listBackups({ limit, skip });
  return apiResponse.success(res, items, buildMeta(total, page, limit));
});

const create = asyncHandler(async (req, res) => {
  const { collections, emailRecipients, emailOnCompletion } = req.body || {};
  const doc = await backupService.runBackup({
    adminId: req.user.id,
    collections,
    emailRecipients,
    emailOnCompletion,
  });
  return apiResponse.success(res, doc, undefined, 201);
});

const download = asyncHandler(async (req, res) => {
  const result = await backupService.downloadBackup(req.params.id);
  return apiResponse.success(res, result);
});

const stream = asyncHandler(async (req, res) => {
  await backupService.streamBackup(req.params.id, res);
});

const email = asyncHandler(async (req, res) => {
  const { recipients } = req.body || {};
  if (!Array.isArray(recipients) || recipients.length === 0) {
    throw ApiError.badRequest('recipients must be a non-empty array');
  }
  const backup = await Backup.findById(req.params.id);
  if (!backup) throw ApiError.notFound('Backup not found');

  await backupService.sendBackupEmail(backup, recipients);
  backup.emailedTo = Array.from(new Set([...(backup.emailedTo || []), ...recipients]));
  await backup.save();

  return apiResponse.success(res, { emailed: recipients });
});

const remove = asyncHandler(async (req, res) => {
  const result = await backupService.deleteBackup(req.params.id);
  return apiResponse.success(res, result);
});

const restore = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) throw ApiError.badRequest('No JSON file uploaded');
  let payload;
  try {
    payload = JSON.parse(req.file.buffer.toString('utf8'));
  } catch {
    throw ApiError.badRequest('Invalid JSON file');
  }
  const wipe = String(req.body.wipe || 'false').toLowerCase() === 'true';
  const report = await backupService.restoreFromJson(payload, { wipe });
  return apiResponse.success(res, { report, wipe });
});

module.exports = { list, create, download, stream, email, remove, restore };