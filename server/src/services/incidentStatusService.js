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

  incident.status = newStatus;
  if (newStatus === 'resolved') incident.resolvedAt = new Date();
  // Reopening (resolved -> investigating) clears it so MTTR ignores unfinished work.
  if (newStatus === 'investigating') incident.resolvedAt = null;
  // closed keeps the resolvedAt it already had.

  incident.timeline.push({
    author: null,
    type: 'status_change',
    message: `Status changed ${oldStatus} → ${newStatus} by ${user.name}`,
  });
  await incident.save();
  return incident;
}

module.exports = { changeStatus };
