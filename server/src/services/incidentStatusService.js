const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const { canTransition } = require('../utils/incidentStatus');
const { canModifyIncident } = require('./permissions');

// Moves an incident to a new status, enforcing permissions and the state machine,
// and records the change on the timeline. Throws AppError on any violation.
async function changeStatus(incident, newStatus, user) {
  if (!canModifyIncident(user, incident)) {
    throw new AppError(403, 'FORBIDDEN', 'Only the assignee or an admin can change this incident');
  }

  const oldStatus = incident.status;
  if (!canTransition(oldStatus, newStatus)) {
    throw new AppError(
      409,
      'INVALID_TRANSITION',
      `Cannot move incident from ${oldStatus} to ${newStatus}`,
    );
  }

  const changes = { status: newStatus };
  if (newStatus === 'resolved') changes.resolvedAt = new Date();
  // Reopening (resolved -> investigating) clears it so MTTR ignores unfinished work.
  if (newStatus === 'investigating') changes.resolvedAt = null;
  // closed keeps the resolvedAt it already had.

  const entry = {
    author: null,
    type: 'status_change',
    message: `Status changed ${oldStatus} → ${newStatus} by ${user.name}`,
  };

  // The filter includes oldStatus, so the update only happens if nobody changed the status
  // since we read it. Without this, two simultaneous requests could both pass the check
  // above and leave an impossible timeline.
  const updated = await Incident.findOneAndUpdate(
    { _id: incident._id, status: oldStatus },
    { $set: changes, $push: { timeline: entry } },
    { new: true },
  );
  if (!updated) {
    throw new AppError(
      409,
      'STATUS_CHANGED',
      'Status was changed by someone else. Reload and try again.',
    );
  }
  return updated;
}

module.exports = { changeStatus };
