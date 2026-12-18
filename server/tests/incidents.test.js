const request = require('supertest');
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

describe('POST /incidents', () => {
  it('creates an incident with defaults and populated references', async () => {
    const res = await request(app)
      .post('/api/v1/incidents')
      .set(authHeader(engineer))
      .send({ title: 'Checkout is failing', service: service.id, severity: 'SEV1' });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('open');
    expect(res.body.data.resolvedAt).toBeNull();
    expect(res.body.data.reportedBy.name).toBe('Eng');
    expect(res.body.data.service.name).toBe('Payments API');
    expect(res.body.data.allowedNextStatuses).toEqual(['investigating', 'resolved']);
  });

  it.each([
    ['missing title', { title: undefined }],
    ['short title', { title: 'abc' }],
    ['bad severity', { severity: 'SEV9' }],
    ['bad service id', { service: 'nope' }],
  ])('rejects %s with 400', async (label, change) => {
    const res = await request(app)
      .post('/api/v1/incidents')
      .set(authHeader(engineer))
      .send({ title: 'Checkout is failing', service: service.id, severity: 'SEV2', ...change });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a service or assignee that does not exist', async () => {
    const ghost = '64b7f0c2a1b2c3d4e5f60718';
    const badService = await request(app)
      .post('/api/v1/incidents')
      .set(authHeader(engineer))
      .send({ title: 'Checkout is failing', service: ghost, severity: 'SEV2' });
    const badAssignee = await request(app)
      .post('/api/v1/incidents')
      .set(authHeader(engineer))
      .send({
        title: 'Checkout is failing',
        service: service.id,
        severity: 'SEV2',
        assignee: ghost,
      });
    expect(badService.body.error.code).toBe('INVALID_SERVICE');
    expect(badAssignee.body.error.code).toBe('INVALID_ASSIGNEE');
  });

  it('requires a token', async () => {
    const res = await request(app).post('/api/v1/incidents').send({});
    expect(res.status).toBe(401);
  });
});

describe('GET /incidents/:id', () => {
  it('returns 400 for a malformed id and 404 for an unknown one', async () => {
    const bad = await request(app).get('/api/v1/incidents/not-an-id').set(authHeader(engineer));
    const missing = await request(app)
      .get('/api/v1/incidents/64b7f0c2a1b2c3d4e5f60718')
      .set(authHeader(engineer));
    expect(bad.status).toBe(400);
    expect(missing.status).toBe(404);
  });
});

describe('GET /incidents (filters, search, pagination)', () => {
  beforeEach(async () => {
    await createIncident(engineer, service.id, { title: 'Database is slow', severity: 'SEV1' });
    await createIncident(engineer, service.id, {
      title: 'Database backup failed',
      severity: 'SEV3',
    });
    await createIncident(engineer, service.id, {
      title: 'Login page broken',
      severity: 'SEV1',
      assignee: admin.user.id,
    });
  });

  const get = (query) => request(app).get(`/api/v1/incidents${query}`).set(authHeader(engineer));

  it('returns everything newest first with paging info', async () => {
    const res = await get('');
    expect(res.body.total).toBe(3);
    expect(res.body.page).toBe(1);
    expect(res.body.data[0].title).toBe('Login page broken');
    expect(res.body.data[0].timeline).toBeUndefined();
  });

  it('filters by severity, assignee and status', async () => {
    expect((await get('?severity=SEV1')).body.total).toBe(2);
    expect((await get(`?assignee=${admin.user.id}`)).body.total).toBe(1);
    expect((await get('?status=resolved')).body.total).toBe(0);
  });

  it('filters by service', async () => {
    const other = await createService(admin.token, admin.user.id, 'Other Service');
    await createIncident(engineer, other.id, { title: 'Other service down' });
    expect((await get(`?service=${other.id}`)).body.total).toBe(1);
  });

  it('searches titles, ignoring case and matching part of a word', async () => {
    const res = await get('?q=DATA');
    expect(res.body.data.map((i) => i.title).sort()).toEqual([
      'Database backup failed',
      'Database is slow',
    ]);
  });

  it('treats search text literally, not as a pattern', async () => {
    expect((await get('?q=.*')).body.total).toBe(0);
  });

  it('paginates and caps limit', async () => {
    const page2 = await get('?limit=2&page=2');
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.total).toBe(3);
    expect((await get('?limit=500')).status).toBe(400);
  });
});

describe('PATCH /incidents/:id', () => {
  it('lets the assignee edit fields but not someone else', async () => {
    const mine = await createIncident(engineer, service.id, { assignee: engineer.user.id });
    const theirs = await createIncident(engineer, service.id, { assignee: admin.user.id });
    const ok = await request(app)
      .patch(`/api/v1/incidents/${mine.id}`)
      .set(authHeader(engineer))
      .send({ severity: 'SEV4' });
    const denied = await request(app)
      .patch(`/api/v1/incidents/${theirs.id}`)
      .set(authHeader(engineer))
      .send({ severity: 'SEV4' });
    expect(ok.body.data.severity).toBe('SEV4');
    expect(denied.status).toBe(403);
  });

  it('ignores a status field (status has its own route)', async () => {
    const incident = await createIncident(engineer, service.id);
    const res = await request(app)
      .patch(`/api/v1/incidents/${incident.id}`)
      .set(authHeader(engineer))
      .send({ status: 'closed', severity: 'SEV3' });
    expect(res.body.data.status).toBe('open');
  });
});

describe('DELETE /incidents/:id', () => {
  it('is admin only', async () => {
    const incident = await createIncident(engineer, service.id);
    const denied = await request(app)
      .delete(`/api/v1/incidents/${incident.id}`)
      .set(authHeader(engineer));
    const ok = await request(app).delete(`/api/v1/incidents/${incident.id}`).set(authHeader(admin));
    expect(denied.status).toBe(403);
    expect(ok.status).toBe(204);
  });
});

describe('deleting a service with incidents', () => {
  it('is blocked with 409 while an incident is open, allowed once it is resolved', async () => {
    const incident = await createIncident(engineer, service.id);
    const blocked = await request(app)
      .delete(`/api/v1/services/${service.id}`)
      .set(authHeader(admin));
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('SERVICE_HAS_OPEN_INCIDENTS');

    await request(app)
      .patch(`/api/v1/incidents/${incident.id}/status`)
      .set(authHeader(engineer))
      .send({ status: 'resolved' });
    const allowed = await request(app)
      .delete(`/api/v1/services/${service.id}`)
      .set(authHeader(admin));
    expect(allowed.status).toBe(204);
  });
});
