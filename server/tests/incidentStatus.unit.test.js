const { STATUSES, canTransition, nextStatuses } = require('../src/utils/incidentStatus');

const allowed = {
  open: ['investigating', 'resolved'],
  investigating: ['resolved'],
  resolved: ['closed', 'investigating'],
  closed: [],
};

describe('canTransition (pure function)', () => {
  // Checks all 16 from/to pairs against the table in the spec.
  it.each(STATUSES.flatMap((from) => STATUSES.map((to) => [from, to])))('%s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(allowed[from].includes(to));
  });

  it('nextStatuses lists the allowed targets', () => {
    expect(nextStatuses('open')).toEqual(['investigating', 'resolved']);
    expect(nextStatuses('closed')).toEqual([]);
  });
});
