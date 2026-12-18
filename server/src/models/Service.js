const mongoose = require('mongoose');
const cleanJson = require('../utils/cleanJson');

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, minlength: 2, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tier: { type: String, enum: ['critical', 'high', 'standard'], default: 'standard' },
  },
  { timestamps: true },
);

serviceSchema.set('toJSON', { transform: cleanJson });

module.exports = mongoose.model('Service', serviceSchema);
