const cloudinary = require('../config/cloudinary');
const ApiError = require('../utils/apiError');
const logger = require('../utils/logger');

const MAX_IMAGES = 6;

function uploadBuffer(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 1200, crop: 'limit', quality: 'auto' }],
      },
      (err, result) => {
        if (err) return reject(err);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

async function uploadOne(file, folder) {
  if (!file || !file.buffer) throw ApiError.badRequest('No file provided');
  try {
    return await uploadBuffer(file.buffer, folder);
  } catch (err) {
    logger.error('cloudinary upload failed', { err: err.message });
    throw ApiError.internal('Image upload failed');
  }
}

async function uploadMany(files, folder, existingCount = 0) {
  if (!Array.isArray(files) || files.length === 0) return [];
  if (existingCount + files.length > MAX_IMAGES) {
    throw ApiError.badRequest(`Maximum ${MAX_IMAGES} images allowed`);
  }
  const out = [];
  for (const file of files) {
    out.push(await uploadOne(file, folder));
  }
  return out;
}

async function deleteOne(publicId) {
  if (!publicId) return { skipped: true };
  try {
    await cloudinary.uploader.destroy(publicId);
    return { deleted: true };
  } catch (err) {
    logger.error('cloudinary delete failed', { publicId, err: err.message });
    return { deleted: false };
  }
}

async function deleteMany(publicIds) {
  if (!Array.isArray(publicIds) || publicIds.length === 0) return [];
  const results = [];
  for (const id of publicIds) {
    results.push({ publicId: id, ...(await deleteOne(id)) });
  }
  return results;
}

module.exports = { MAX_IMAGES, uploadOne, uploadMany, deleteOne, deleteMany };