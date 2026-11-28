const mongoose = require('mongoose');

const collaborationRequestSchema = new mongoose.Schema(
  {
    innovation: { type: mongoose.Schema.Types.ObjectId, ref: 'Innovation', required: true },
    fromUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    toUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
    },
    respondedAt: { type: Date, default: null },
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

collaborationRequestSchema.index({ toUser: 1, status: 1, createdAt: -1 });
collaborationRequestSchema.index({ fromUser: 1, createdAt: -1 });
collaborationRequestSchema.index({ innovation: 1, fromUser: 1, toUser: 1 });

module.exports = mongoose.model('CollaborationRequest', collaborationRequestSchema);