const mongoose = require('mongoose');
const { hashPassword, comparePassword } = require('../utils/password');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    password: { type: String, required: true, minlength: 8, select: false },
    avatarUrl: { type: String, default: '' },
    avatarPublicId: { type: String, default: '' },
    location: { type: String, trim: true, default: '' },
    phone: { type: String, default: '' },
    whatsapp: { type: String, default: '' },
    profession: { type: String, trim: true, default: '' },
    field: { type: mongoose.Schema.Types.ObjectId, ref: 'Field', default: null },
    bio: { type: String, maxlength: 500, default: '' },
    skills: { type: [String], default: [] },
    linkedinUrl: { type: String, default: '' },
    portfolioUrl: { type: String, default: '' },
    role: { type: String, enum: ['innovator', 'admin'], default: 'innovator' },
    roles: { type: [{ type: String, enum: ['innovator', 'admin'] }], default: [] },
    status: {
      type: String,
      enum: ['pending', 'active', 'rejected', 'inactive'],
      default: 'pending',
    },
    emailVerified: { type: Boolean, default: false },
    emailVerifiedAt: { type: Date, default: null },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' },
    lastLoginAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        delete ret.avatarPublicId;
        return ret;
      },
    },
  }
);

userSchema.index({ status: 1, role: 1 });
userSchema.index({ status: 1, roles: 1 });
userSchema.index({ field: 1 });

userSchema.pre('save', async function hashPw(next) {
  if (!this.isModified('password')) return next();
  this.password = await hashPassword(this.password);
  next();
});

userSchema.methods.comparePassword = function compare(plain) {
  return comparePassword(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);