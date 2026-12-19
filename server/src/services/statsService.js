const Incident = require('../models/Incident');

const OPEN_STATUSES = ['open', 'investigating'];
const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];

// Counts unfinished incidents per severity. Severities with none are returned as 0.
async function openBySeverity() {
  const rows = await Incident.aggregate([
    { $match: { status: { $in: OPEN_STATUSES } } },
    { $group: { _id: '$severity', count: { $sum: 1 } } },
  ]);
  const counts = {};
  for (const severity of SEVERITIES) counts[severity] = 0;
  for (const row of rows) counts[row._id] = row.count;
  return counts;
}

// Incidents per service (all-time and still open), with the service name looked up.
async function perService() {
  return Incident.aggregate([
    {
      $group: {
        _id: '$service',
        total: { $sum: 1 },
        open: { $sum: { $cond: [{ $in: ['$status', OPEN_STATUSES] }, 1, 0] } },
      },
    },
    { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
    {
      $project: {
        _id: 0,
        serviceId: { $toString: '$_id' },
        // A deleted service has no match, so the name is null.
        name: { $ifNull: [{ $arrayElemAt: ['$service.name', 0] }, null] },
        total: 1,
        open: 1,
      },
    },
    { $sort: { total: -1 } },
  ]);
}

// MTTR (mean time to resolve) = average of (resolvedAt - createdAt) over incidents
// that were resolved or closed. Dates subtract to milliseconds in MongoDB.
async function mttr() {
  const [row] = await Incident.aggregate([
    { $match: { status: { $in: ['resolved', 'closed'] }, resolvedAt: { $ne: null } } },
    {
      $group: {
        _id: null,
        avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } },
        resolvedCount: { $sum: 1 },
      },
    },
  ]);
  if (!row) return { mttrMs: null, mttrHours: null, resolvedCount: 0 };
  return {
    mttrMs: Math.round(row.avgMs),
    mttrHours: Math.round((row.avgMs / 3600000) * 100) / 100,
    resolvedCount: row.resolvedCount,
  };
}

async function getSummary() {
  const [openIncidentsBySeverity, incidentsPerService, mttrStats] = await Promise.all([
    openBySeverity(),
    perService(),
    mttr(),
  ]);
  return { openBySeverity: openIncidentsBySeverity, perService: incidentsPerService, ...mttrStats };
}

module.exports = { getSummary };
