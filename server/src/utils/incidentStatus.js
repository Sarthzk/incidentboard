// The ONE place that defines the incident lifecycle:
//   open -> investigating -> resolved -> closed
// plus shortcuts open -> resolved, and reopening resolved -> investigating.
// Every status change on the server goes through canTransition().
const STATUSES = ['open', 'investigating', 'resolved', 'closed'];

const TRANSITIONS = Object.freeze({
  open: ['investigating', 'resolved'],
  investigating: ['resolved'],
  resolved: ['closed', 'investigating'],
  closed: [], // terminal
});

function canTransition(from, to) {
  return TRANSITIONS[from].includes(to);
}

function nextStatuses(from) {
  return TRANSITIONS[from];
}

module.exports = { STATUSES, TRANSITIONS, canTransition, nextStatuses };
