const request = require('supertest');
const { STATUSES, canTransition } = require('../src/utils/incidentStatus');
const {
  app,
  startDb,
  stopDb,
  clearDb,
  registerUser,
  createService,
  createIncident,
  authHeader,
} = require('./helpers');

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

let admin;
let engineer;
let service;

beforeEach(async () => {
  admin = await registerUser('Admin', 'admin@example.com');
  engineer = await registerUser('Eng', 'eng@example.com');
  service = await createService(admin.token, admin.user.id);
});

const setStatus = (user, id, status) =>
  request(app).patch(`/api/v1/incidents/${id}/status`).set(authHeader(user)).send({ status });

// Walks an incident along the shortest legal path to reach the given status.
async function incidentInStatus(status) {
  const incident = await createIncident(engineer, service.id);
  const path = {
    open: [],
    investigating: ['investigating'],
    resolved: ['resolved'],
    closed: ['resolved', 'closed'],
  };
  for (const step of path[status]) await setStatus(engineer, incident.id, step);
  return incident;
}

describe('status state machine, all 16 from/to pairs', () => {
  const pairs = STATUSES.flatMap((from) => STATUSES.map((to) => [from, to]));

  it.each(pairs)('%s -> %s', async (from, to) => {
    const incident = await incidentInStatus(from);
    const res = await setStatus(engineer, incident.id, to);
    if (canTransition(from, to)) {
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(to);
    } else {
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INVALID_TRANSITION');
      expect(res.body.error.message).toBe(`Cannot move incident from ${from} to ${to}`);
    }
  });
});

describe('resolvedAt', () => {
  it('is set on resolve, cleared on reopen, kept on close', async () => {
    const incident = await createIncident(engineer, service.id);
    const resolved = await setStatus(engineer, incident.id, 'resolved');
    expect(resolved.body.data.resolvedAt).toEqual(expect.any(String));

    const reopened = await setStatus(engineer, incident.id, 'investigating');
    expect(reopened.body.data.resolvedAt).toBeNull();

    const resolvedAgain = await setStatus(engineer, incident.id, 'resolved');
    const closed = await setStatus(engineer, incident.id, 'closed');
    expect(closed.body.data.resolvedAt).toBe(resolvedAgain.body.data.resolvedAt);
  });
});

describe('timeline', () => {
  it('appends a system entry for every status change', async () => {
    const incident = await createIncident(engineer, service.id);
    const res = await setStatus(engineer, incident.id, 'investigating');
    const entry = res.body.data.timeline[0];
    expect(entry.type).toBe('status_change');
    expect(entry.author).toBeNull();
    expect(entry.message).toBe('Status changed open → investigating by Eng');
  });

  it('adds a note with its author, and rejects an empty note', async () => {
    const incident = await createIncident(engineer, service.id);
    const ok = await request(app)
      .post(`/api/v1/incidents/${incident.id}/updates`)
      .set(authHeader(admin))
      .send({ message: 'Rolled back the deploy' });
    const empty = await request(app)
      .post(`/api/v1/incidents/${incident.id}/updates`)
      .set(authHeader(admin))
      .send({ message: '   ' });
    expect(ok.status).toBe(201);
    expect(ok.body.data.timeline[0].author.name).toBe('Admin');
    expect(ok.body.data.timeline[0].type).toBe('note');
    expect(empty.status).toBe(400);
  });

  it('keeps entries in the order they were added', async () => {
    const incident = await createIncident(engineer, service.id);
    await setStatus(engineer, incident.id, 'investigating');
    const res = await request(app)
      .post(`/api/v1/incidents/${incident.id}/updates`)
      .set(authHeader(engineer))
      .send({ message: 'Found the cause' });
    expect(res.body.data.timeline.map((t) => t.type)).toEqual(['status_change', 'note']);
  });
});

describe('permissions on status changes', () => {
  it('blocks an engineer on an incident assigned to someone else (403)', async () => {
    const incident = await createIncident(admin, service.id, { assignee: admin.user.id });
    const res = await setStatus(engineer, incident.id, 'investigating');
    expect(res.status).toBe(403);
  });

  it('allows the assignee, anyone on unassigned incidents, and admins always', async () => {
    const mine = await createIncident(admin, service.id, { assignee: engineer.user.id });
    const unassigned = await createIncident(admin, service.id);
    const theirs = await createIncident(admin, service.id, { assignee: engineer.user.id });
    expect((await setStatus(engineer, mine.id, 'investigating')).status).toBe(200);
    expect((await setStatus(engineer, unassigned.id, 'investigating')).status).toBe(200);
    expect((await setStatus(admin, theirs.id, 'investigating')).status).toBe(200);
  });

  it('rejects an unknown status with 400 and an unknown incident with 404', async () => {
    const incident = await createIncident(engineer, service.id);
    expect((await setStatus(engineer, incident.id, 'exploded')).status).toBe(400);
    expect((await setStatus(engineer, '64b7f0c2a1b2c3d4e5f60718', 'resolved')).status).toBe(404);
  });
});

describe('simultaneous status changes', () => {
  it('never leaves an impossible timeline', async () => {
    const incident = await createIncident(engineer, service.id);
    const results = await Promise.all(
      ['investigating', 'resolved', 'investigating', 'resolved'].map((status) =>
        setStatus(engineer, incident.id, status),
      ),
    );
    const detail = await request(app)
      .get(`/api/v1/incidents/${incident.id}`)
      .set(authHeader(admin));
    const moves = detail.body.data.timeline.map((t) => t.message.match(/changed (\w+) → (\w+)/));

    // One timeline entry per successful request, and each move starts where the last one ended.
    expect(moves).toHaveLength(results.filter((r) => r.status === 200).length);
    let current = 'open';
    for (const [, from, to] of moves) {
      expect(from).toBe(current);
      current = to;
    }
    expect(detail.body.data.status).toBe(current);
  });
});
