const mongoose = require('mongoose');

const userSettingsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    showContact: { type: Boolean, default: true },
    showEmail: { type: Boolean, default: false },
    allowCollaborationRequests: { type: Boolean, default: true },
    defaultField: { type: mongoose.Schema.Types.ObjectId, ref: 'Field', default: null },
    defaultStage: {
      type: String,
      enum: ['concept', 'prototype', 'live', 'patented'],
      default: 'concept',
    },
    notifyEmail: { type: Boolean, default: true },
    notifySms: { type: Boolean, default: true },
    notifyInapp: { type: Boolean, default: true },
    notifyCollaboration: { type: Boolean, default: true },
    notifyComments: { type: Boolean, default: true },
    profileVisibility: {
      type: String,
      enum: ['public', 'registered_only'],
      default: 'public',
    },
    language: { type: String, enum: ['en', 'sw'], default: 'en' },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('UserSettings', userSettingsSchema);