const request = require('supertest');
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

let admin;
let engineer;

beforeEach(async () => {
  admin = await registerUser('Admin', 'admin@example.com'); // first user is admin
  engineer = await registerUser('Eng', 'eng@example.com');
});

describe('POST /services', () => {
  it('lets an admin create a service with the owner populated', async () => {
    const res = await request(app)
      .post('/api/v1/services')
      .set(authHeader(admin))
      .send({ name: 'Payments API', owner: admin.user.id, tier: 'critical' });
    expect(res.status).toBe(201);
    expect(res.body.data.tier).toBe('critical');
    expect(res.body.data.owner.name).toBe('Admin');
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });

  it('forbids engineers (403) and anonymous users (401)', async () => {
    const body = { name: 'X Service', owner: admin.user.id };
    const asEngineer = await request(app)
      .post('/api/v1/services')
      .set(authHeader(engineer))
      .send(body);
    const anonymous = await request(app).post('/api/v1/services').send(body);
    expect(asEngineer.status).toBe(403);
    expect(anonymous.status).toBe(401);
  });

  it('rejects a duplicate name with 409', async () => {
    await createService(admin.token, admin.user.id, 'Payments API');
    const res = await request(app)
      .post('/api/v1/services')
      .set(authHeader(admin))
      .send({ name: 'Payments API', owner: admin.user.id });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SERVICE_NAME_TAKEN');
  });

  it.each([
    ['short name', { name: 'A' }],
    ['bad tier', { tier: 'urgent' }],
    ['missing owner', { owner: undefined }],
    ['bad owner id', { owner: 'xyz' }],
  ])('rejects %s with 400', async (label, change) => {
    const res = await request(app)
      .post('/api/v1/services')
      .set(authHeader(admin))
      .send({ name: 'Valid Name', owner: admin.user.id, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an owner that does not exist with 400', async () => {
    const res = await request(app)
      .post('/api/v1/services')
      .set(authHeader(admin))
      .send({ name: 'Valid Name', owner: '64b7f0c2a1b2c3d4e5f60718' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_OWNER');
  });
});

describe('GET /services', () => {
  it('lets any logged-in user list services sorted by name', async () => {
    await createService(admin.token, admin.user.id, 'Zeta');
    await createService(admin.token, admin.user.id, 'Alpha');
    const res = await request(app).get('/api/v1/services').set(authHeader(engineer));
    expect(res.status).toBe(200);
    expect(res.body.data.map((s) => s.name)).toEqual(['Alpha', 'Zeta']);
  });
});

describe('PATCH /services/:id', () => {
  it('lets an admin update, and forbids an engineer', async () => {
    const service = await createService(admin.token, admin.user.id);
    const ok = await request(app)
      .patch(`/api/v1/services/${service.id}`)
      .set(authHeader(admin))
      .send({ tier: 'high' });
    const denied = await request(app)
      .patch(`/api/v1/services/${service.id}`)
      .set(authHeader(engineer))
      .send({ tier: 'high' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.tier).toBe('high');
    expect(denied.status).toBe(403);
  });

  it('returns 400 for a bad id, 404 for an unknown id, 400 for an empty body', async () => {
    const service = await createService(admin.token, admin.user.id);
    const bad = await request(app)
      .patch('/api/v1/services/xyz')
      .set(authHeader(admin))
      .send({ tier: 'high' });
    const missing = await request(app)
      .patch('/api/v1/services/64b7f0c2a1b2c3d4e5f60718')
      .set(authHeader(admin))
      .send({ tier: 'high' });
    const empty = await request(app)
      .patch(`/api/v1/services/${service.id}`)
      .set(authHeader(admin))
      .send({});
    expect(bad.status).toBe(400);
    expect(missing.status).toBe(404);
    expect(empty.status).toBe(400);
  });

  it('rejects renaming to another service name with 409 but allows keeping its own name', async () => {
    const a = await createService(admin.token, admin.user.id, 'Alpha');
    await createService(admin.token, admin.user.id, 'Beta');
    const clash = await request(app)
      .patch(`/api/v1/services/${a.id}`)
      .set(authHeader(admin))
      .send({ name: 'Beta' });
    const same = await request(app)
      .patch(`/api/v1/services/${a.id}`)
      .set(authHeader(admin))
      .send({ name: 'Alpha' });
    expect(clash.status).toBe(409);
    expect(same.status).toBe(200);
  });
});

describe('DELETE /services/:id', () => {
  it('lets an admin delete (204) and the service is gone', async () => {
    const service = await createService(admin.token, admin.user.id);
    const res = await request(app).delete(`/api/v1/services/${service.id}`).set(authHeader(admin));
    const list = await request(app).get('/api/v1/services').set(authHeader(admin));
    expect(res.status).toBe(204);
    expect(list.body.data).toHaveLength(0);
  });

  it('forbids engineers (403) and returns 404 for unknown ids', async () => {
    const service = await createService(admin.token, admin.user.id);
    const denied = await request(app)
      .delete(`/api/v1/services/${service.id}`)
      .set(authHeader(engineer));
    const missing = await request(app)
      .delete('/api/v1/services/64b7f0c2a1b2c3d4e5f60718')
      .set(authHeader(admin));
    expect(denied.status).toBe(403);
    expect(missing.status).toBe(404);
  });
});

describe('middleware order: auth is checked before validation', () => {
  it('answers 401 or 403 (not 400) to callers who may not create services, even with a bad body', async () => {
    const badBody = { name: 'A', tier: 'urgent' };
    const asEngineer = await request(app)
      .post('/api/v1/services')
      .set(authHeader(engineer))
      .send(badBody);
    const anonymous = await request(app).post('/api/v1/services').send(badBody);
    expect(asEngineer.status).toBe(403);
    expect(anonymous.status).toBe(401);
  });
});
