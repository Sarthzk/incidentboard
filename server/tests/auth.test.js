const request = require('supertest');
const { app, startDb, stopDb, clearDb, registerUser } = require('./helpers');

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

const validUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'password123' };

describe('POST /auth/register', () => {
  it('creates a user, returns a token, and never returns the password hash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send(validUser);
    expect(res.status).toBe(201);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe('asha@example.com');
    expect(res.body.data.user.id).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|password123|_id/);
  });

  it('makes the first user admin and later users engineers', async () => {
    const first = await registerUser('First', 'first@example.com');
    const second = await registerUser('Second', 'second@example.com');
    expect(first.user.role).toBe('admin');
    expect(second.user.role).toBe('engineer');
  });

  it('rejects a duplicate email with 409', async () => {
    await registerUser('Asha', 'asha@example.com');
    const res = await request(app).post('/api/v1/auth/register').send(validUser);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('treats email case-insensitively for duplicates', async () => {
    await registerUser('Asha', 'asha@example.com');
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...validUser, email: 'ASHA@Example.com' });
    expect(res.status).toBe(409);
  });

  it.each([
    ['short password', { password: 'short' }],
    ['bad email', { email: 'not-an-email' }],
    ['short name', { name: 'A' }],
    ['missing name', { name: undefined }],
  ])('rejects %s with 400 and details', async (label, change) => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...validUser, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('POST /auth/login', () => {
  beforeEach(() => registerUser('Asha Rao', 'asha@example.com'));

  it('returns a token for correct credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'asha@example.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
  });

  it('returns 401 for a wrong password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'asha@example.com', password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns the same 401 for an unknown email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('GET /auth/me (protected route)', () => {
  it('returns the current user with a valid token', async () => {
    const { token } = await registerUser('Asha Rao', 'asha@example.com');
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('asha@example.com');
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 for a garbage token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });

  it('returns 401 when the user has been deleted', async () => {
    const { token, user } = await registerUser('Asha Rao', 'asha@example.com');
    await require('../src/models/User').findByIdAndDelete(user.id);
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});

describe('unknown routes', () => {
  it('return 404 in the standard error shape', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
