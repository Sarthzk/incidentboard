const request = require('supertest');
const Incident = require('../src/models/Incident');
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

const HOUR = 3600000;
const get = (user) => request(app).get('/api/v1/stats/summary').set(authHeader(user));

// Inserts an incident directly so createdAt/resolvedAt are exactly what the test needs.
function insertIncident(user, serviceId, fields) {
  return Incident.collection.insertOne({
    title: 'Fixture incident',
    service: require('mongoose').Types.ObjectId.createFromHexString(serviceId),
    reportedBy: require('mongoose').Types.ObjectId.createFromHexString(user.user.id),
    severity: 'SEV3',
    status: 'open',
    resolvedAt: null,
    timeline: [],
    ...fields,
  });
}

describe('GET /stats/summary', () => {
  it('requires a token', async () => {
    expect((await request(app).get('/api/v1/stats/summary')).status).toBe(401);
  });

  it('returns zeros and null MTTR when there are no incidents', async () => {
    const admin = await registerUser('Admin', 'admin@example.com');
    const res = await get(admin);
    expect(res.body.data.openBySeverity).toEqual({ SEV1: 0, SEV2: 0, SEV3: 0, SEV4: 0 });
    expect(res.body.data.mttrMs).toBeNull();
    expect(res.body.data.perService).toEqual([]);
  });

  it('computes MTTR from resolved and closed incidents only', async () => {
    const admin = await registerUser('Admin', 'admin@example.com');
    const service = await createService(admin.token, admin.user.id);
    const start = new Date('2026-01-01T00:00:00Z');
    const at = (hours) => new Date(start.getTime() + hours * HOUR);

    // Resolved after 1h, closed after 3h -> MTTR 2h.
    await insertIncident(admin, service.id, {
      createdAt: start,
      resolvedAt: at(1),
      status: 'resolved',
    });
    await insertIncident(admin, service.id, {
      createdAt: start,
      resolvedAt: at(3),
      status: 'closed',
    });
    // Not counted: still open, and one that was reopened (resolvedAt cleared).
    await insertIncident(admin, service.id, { createdAt: start, status: 'open' });
    await insertIncident(admin, service.id, { createdAt: start, status: 'investigating' });

    const res = await get(admin);
    expect(res.body.data.mttrMs).toBe(2 * HOUR);
    expect(res.body.data.mttrHours).toBe(2);
    expect(res.body.data.resolvedCount).toBe(2);
  });

  it('counts only unfinished incidents by severity', async () => {
    const admin = await registerUser('Admin', 'admin@example.com');
    const service = await createService(admin.token, admin.user.id);
    await createIncident(admin, service.id, { severity: 'SEV1' });
    await createIncident(admin, service.id, { severity: 'SEV1' });
    const done = await createIncident(admin, service.id, { severity: 'SEV2' });
    await request(app)
      .patch(`/api/v1/incidents/${done.id}/status`)
      .set(authHeader(admin))
      .send({ status: 'resolved' });

    const res = await get(admin);
    expect(res.body.data.openBySeverity).toEqual({ SEV1: 2, SEV2: 0, SEV3: 0, SEV4: 0 });
  });

  it('groups incidents per service with names', async () => {
    const admin = await registerUser('Admin', 'admin@example.com');
    const a = await createService(admin.token, admin.user.id, 'Alpha');
    const b = await createService(admin.token, admin.user.id, 'Beta');
    await createIncident(admin, a.id);
    await createIncident(admin, a.id);
    await createIncident(admin, b.id);

    const res = await get(admin);
    expect(res.body.data.perService).toEqual([
      { serviceId: a.id, name: 'Alpha', total: 2, open: 2 },
      { serviceId: b.id, name: 'Beta', total: 1, open: 1 },
    ]);
  });
});
