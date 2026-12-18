// Admins can change any incident. Engineers can change an incident only if it is
// unassigned or assigned to them. `incident.assignee` must be an id (not populated).
function canModifyIncident(user, incident) {
  if (user.role === 'admin') return true;
  if (!incident.assignee) return true;
  return incident.assignee.equals(user._id);
}

module.exports = { canModifyIncident };
