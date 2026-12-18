const mongoose = require('mongoose');
const cleanJson = require('../utils/cleanJson');
const { STATUSES } = require('../utils/incidentStatus');

const { ObjectId } = mongoose.Schema.Types;

// author is null for system entries (e.g. automatic status-change messages).
const timelineEntrySchema = new mongoose.Schema({
  author: { type: ObjectId, ref: 'User', default: null },
  message: { type: String, required: true, trim: true, minlength: 1, maxlength: 1000 },
  type: { type: String, enum: ['note', 'status_change'], default: 'note' },
  createdAt: { type: Date, default: Date.now },
});
timelineEntrySchema.set('toJSON', { transform: cleanJson });

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    service: { type: ObjectId, ref: 'Service', required: true },
    severity: { type: String, enum: ['SEV1', 'SEV2', 'SEV3', 'SEV4'], required: true },
    status: { type: String, enum: STATUSES, default: 'open' },
    assignee: { type: ObjectId, ref: 'User', default: null },
    reportedBy: { type: ObjectId, ref: 'User', required: true },
    resolvedAt: { type: Date, default: null },
    timeline: [timelineEntrySchema],
  },
  { timestamps: true },
);

incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ service: 1 });
incidentSchema.index({ title: 'text' });
incidentSchema.set('toJSON', { transform: cleanJson });

module.exports = mongoose.model('Incident', incidentSchema);
