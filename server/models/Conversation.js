const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    pairKey: { type: String, required: true, unique: true },
    participants: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      validate: {
        validator: (v) => Array.isArray(v) && v.length === 2,
        message: 'A conversation must have exactly 2 participants',
      },
    },
    innovation: { type: mongoose.Schema.Types.ObjectId, ref: 'Innovation', default: null },
    subject: { type: String, default: '' },
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
    lastMessageAt: { type: Date, default: null },
    unreadCounts: { type: Map, of: Number, default: {} },
    hiddenFor: { type: [mongoose.Schema.Types.ObjectId], ref: 'User', default: [] },
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
    startedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.pairKey;
        return ret;
      },
    },
  }
);

conversationSchema.index({ participants: 1, status: 1, lastMessageAt: -1 });
conversationSchema.index({ hiddenFor: 1 });

conversationSchema.pre('validate', function setPair(next) {
  if (Array.isArray(this.participants) && this.participants.length === 2) {
    const ids = this.participants.map((p) => p.toString()).sort();
    this.pairKey = ids.join(':');
  }
  next();
});

module.exports = mongoose.model('Conversation', conversationSchema);