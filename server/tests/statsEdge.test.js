const request = require('supertest');
const mongoose = require('mongoose');
const Incident = require('../src/models/Incident');
const {
  app,
  startDb,
  stopDb,
  clearDb,
  registerUser,
  createService,
  authHeader,
} = require('./helpers');

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

const id = (hex) => mongoose.Types.ObjectId.createFromHexString(hex);

function insertIncident(user, serviceId, fields) {
  return Incident.collection.insertOne({
    title: 'Fixture incident',
    service: serviceId,
    reportedBy: id(user.user.id),
    severity: 'SEV3',
    status: 'open',
    resolvedAt: null,
    timeline: [],
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...fields,
  });
}

describe('GET /stats/summary boundary cases', () => {
  it('ignores a resolved incident with no resolvedAt in MTTR, and resolved ones in openBySeverity', async () => {
    const admin = await registerUser('Admin', 'admin@example.com');
    const service = await createService(admin.token, admin.user.id);
    await insertIncident(admin, id(service.id), { status: 'resolved', resolvedAt: null });
    const res = await request(app).get('/api/v1/stats/summary').set(authHeader(admin));
    expect(res.body.data.mttrMs).toBeNull();
    expect(res.body.data.resolvedCount).toBe(0);
    expect(res.body.data.openBySeverity.SEV3).toBe(0);
  });

  it('still lists incidents of a deleted service, with a null name', async () => {
    const admin = await registerUser('Admin', 'admin@example.com');
    const deletedServiceId = new mongoose.Types.ObjectId();
    await insertIncident(admin, deletedServiceId, { status: 'resolved' });
    const res = await request(app).get('/api/v1/stats/summary').set(authHeader(admin));
    expect(res.body.data.perService).toEqual([
      { serviceId: deletedServiceId.toString(), name: null, total: 1, open: 0 },
    ]);
  });
});
