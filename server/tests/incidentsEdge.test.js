const request = require('supertest');
const Incident = require('../src/models/Incident');
const User = require('../src/models/User');
const { changeStatus } = require('../src/services/incidentStatusService');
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

const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';
let admin;
let engineer;
let other;
let service;

beforeEach(async () => {
  admin = await registerUser('Admin', 'admin@example.com');
  engineer = await registerUser('Eng', 'eng@example.com');
  other = await registerUser('Other', 'other@example.com');
  service = await createService(admin.token, admin.user.id);
});

const api = (method, path, user, body) =>
  request(app)[method](`/api/v1/incidents${path}`).set(authHeader(user)).send(body);

describe('notes (POST /incidents/:id/updates)', () => {
  it('are open to any signed-in user, even on an incident assigned to someone else', async () => {
    const incident = await createIncident(admin, service.id, { assignee: admin.user.id });
    const res = await api('post', `/${incident.id}/updates`, engineer, {
      message: 'Seeing it too',
    });
    expect(res.status).toBe(201);
  });

  it('return 404 for an unknown incident', async () => {
    expect((await api('post', `/${UNKNOWN_ID}/updates`, engineer, { message: 'hi' })).status).toBe(
      404,
    );
  });
});

describe('unknown ids and delete', () => {
  it('PATCH and DELETE return 404 for an unknown incident', async () => {
    expect((await api('patch', `/${UNKNOWN_ID}`, admin, { severity: 'SEV1' })).status).toBe(404);
    expect((await api('delete', `/${UNKNOWN_ID}`, admin)).status).toBe(404);
  });

  it('a deleted incident can no longer be fetched', async () => {
    const incident = await createIncident(engineer, service.id);
    expect((await api('delete', `/${incident.id}`, admin)).status).toBe(204);
    expect((await api('get', `/${incident.id}`, admin)).status).toBe(404);
  });
});

describe('PATCH edge cases', () => {
  it('lets anyone edit once the incident is unassigned, and an admin edit any incident', async () => {
    const incident = await createIncident(engineer, service.id, { assignee: admin.user.id });
    expect((await api('patch', `/${incident.id}`, other, { severity: 'SEV4' })).status).toBe(403);
    const unassign = await api('patch', `/${incident.id}`, admin, { assignee: null });
    expect(unassign.body.data.assignee).toBeNull();
    expect((await api('patch', `/${incident.id}`, other, { severity: 'SEV4' })).status).toBe(200);
    const asAdmin = await api('patch', `/${incident.id}`, admin, { severity: 'SEV3' });
    expect(asAdmin.body.data.severity).toBe('SEV3');
  });

  it('rejects a service or assignee that does not exist', async () => {
    const incident = await createIncident(engineer, service.id);
    const badService = await api('patch', `/${incident.id}`, engineer, { service: UNKNOWN_ID });
    const badAssignee = await api('patch', `/${incident.id}`, engineer, { assignee: UNKNOWN_ID });
    expect(badService.body.error.code).toBe('INVALID_SERVICE');
    expect(badAssignee.body.error.code).toBe('INVALID_ASSIGNEE');
  });
});

describe('validation limits', () => {
  it('rejects an empty PATCH body and out-of-range titles or descriptions', async () => {
    const incident = await createIncident(engineer, service.id);
    const patch = (body) => api('patch', `/${incident.id}`, engineer, body);
    expect((await patch({})).status).toBe(400);
    expect((await patch({ title: 'abcd' })).status).toBe(400);
    expect((await patch({ title: 'a'.repeat(121) })).status).toBe(400);
    expect((await patch({ description: 'a'.repeat(2001) })).status).toBe(400);
    expect((await patch({ title: 'a'.repeat(120) })).status).toBe(200);
  });

  it('rejects a bad limit or page in the list query', async () => {
    for (const query of ['limit=0', 'limit=abc', 'limit=51', 'page=0']) {
      expect((await api('get', `?${query}`, engineer)).status).toBe(400);
    }
  });
});

describe('list: combined filters and paging', () => {
  it('combines filters with AND, and an empty page past the end still reports the total', async () => {
    const make = (title, severity) => createIncident(engineer, service.id, { title, severity });
    await make('Database down', 'SEV1');
    const moved = await make('Database slow', 'SEV1');
    await make('Database odd', 'SEV2');
    await api('patch', `/${moved.id}/status`, engineer, { status: 'investigating' });

    const both = await api('get', '?status=open&severity=SEV1&q=database', engineer);
    expect(both.body.total).toBe(1);
    expect(both.body.data[0].title).toBe('Database down');

    const past = await api('get', '?page=99', engineer);
    expect(past.body.data).toEqual([]);
    expect(past.body.total).toBe(3);
  });
});

describe('changeStatus with a stale incident', () => {
  it('answers 409 STATUS_CHANGED and writes nothing when the status moved underneath it', async () => {
    const created = await createIncident(engineer, service.id);
    const stale = await Incident.findById(created.id);
    await Incident.updateOne({ _id: created.id }, { status: 'investigating' });
    const adminDoc = await User.findById(admin.user.id);

    await expect(changeStatus(stale, 'resolved', adminDoc)).rejects.toMatchObject({
      status: 409,
      code: 'STATUS_CHANGED',
    });
    const after = await Incident.findById(created.id);
    expect(after.status).toBe('investigating');
    expect(after.timeline).toHaveLength(0);
  });
});
