const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const apiResponse = require('../../utils/apiResponse');
const ApiError = require('../../utils/apiError');
const Innovation = require('../../models/Innovation');
const UserSettings = require('../../models/UserSettings');
const emailService = require('../../services/emailService');
const env = require('../../config/env');

const create = asyncHandler(async (req, res) => {
  const { innovationId, name, email, message } = req.body || {};
  const contactName = typeof name === 'string' ? name.trim() : '';
  const contactEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const contactMessage = typeof message === 'string' ? message.trim() : '';

  if (!mongoose.Types.ObjectId.isValid(innovationId)) {
    throw ApiError.badRequest('A valid innovationId is required');
  }
  if (!contactName || contactName.length > 100) {
    throw ApiError.badRequest('Name is required and must be 100 characters or fewer');
  }
  if (
    contactEmail.length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)
  ) {
    throw ApiError.badRequest('A valid email address is required');
  }
  if (!contactMessage || contactMessage.length > 1000) {
    throw ApiError.badRequest('Message is required and must be 1000 characters or fewer');
  }

  const innovation = await Innovation.findById(innovationId)
    .populate('owner', 'fullName email phone');
  if (!innovation || innovation.status !== 'published' || !innovation.isActive || !innovation.owner) {
    throw ApiError.notFound('Innovation not found');
  }

  const settings = await UserSettings.findOne({ user: innovation.owner._id })
    .select('allowCollaborationRequests');
  if (settings && settings.allowCollaborationRequests === false) {
    throw ApiError.forbidden('This innovator is not accepting contact requests');
  }

  const link = `${env.APP_URL}/innovations/${innovation._id}`;
  await emailService.sendPublicCollaborationRequestEmail({
    owner: innovation.owner,
    requester: { fullName: contactName, email: contactEmail },
    innovation,
    message: contactMessage,
    link,
  });

  return apiResponse.success(res, { message: 'Your message was sent to the innovator' }, undefined, 201);
});

module.exports = { create };
