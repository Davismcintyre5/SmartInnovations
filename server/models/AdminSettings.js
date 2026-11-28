const mongoose = require('mongoose');

const adminSettingsSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    backup: {
      enabled: { type: Boolean, default: false },
      frequency: {
        type: String,
        enum: ['hourly', 'every6h', 'daily', 'weekly', 'monthly'],
        default: 'daily',
      },
      hour: { type: Number, min: 0, max: 23, default: 3 },
      minute: { type: Number, min: 0, max: 59, default: 0 },
      dayOfWeek: { type: Number, min: 0, max: 6, default: 1 },
      dayOfMonth: { type: Number, min: 1, max: 28, default: 1 },
      collections: { type: [String], default: [] },
      emailOnCompletion: { type: Boolean, default: true },
      emailRecipients: { type: [String], default: [] },
      keepLast: { type: Number, default: 10 },
    },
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

module.exports = mongoose.model('AdminSettings', adminSettingsSchema);