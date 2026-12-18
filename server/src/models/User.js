const mongoose = require('mongoose');
const cleanJson = require('../utils/cleanJson');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'engineer'], default: 'engineer' },
  },
  { timestamps: true },
);

userSchema.set('toJSON', { transform: cleanJson });

module.exports = mongoose.model('User', userSchema);
