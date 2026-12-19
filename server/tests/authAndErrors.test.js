const request = require('supertest');
const jwt = require('jsonwebtoken');
const env = require('../src/config/env');
const errorHandler = require('../src/middleware/errorHandler');
const AppError = require('../src/utils/AppError');
const User = require('../src/models/User');
const { app, startDb, stopDb, clearDb, registerUser } = require('./helpers');

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

const register = (body) => request(app).post('/api/v1/auth/register').send(body);
const me = (authorization) =>
  request(app).get('/api/v1/auth/me').set('Authorization', authorization);

describe('register and login input rules', () => {
  it('rejects passwords outside 8 to 72 characters and bad emails with VALIDATION_ERROR', async () => {
    const good = { name: 'Sam', email: 'sam@example.com', password: 'password123' };
    for (const bad of [
      { ...good, password: 'short' },
      { ...good, password: 'a'.repeat(73) },
      { ...good, email: 'not-an-email' },
      { name: 'Sam', password: 'password123' },
    ]) {
      const res = await register(bad);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
    expect((await register({ ...good, password: 'a'.repeat(72) })).status).toBe(201);
  });

  it('logs in with a differently-cased email', async () => {
    await registerUser('Sam', 'sam@example.com');
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: '  SAM@Example.COM ', password: 'password123' });
    expect(res.status).toBe(200);
  });
});

describe('token and header handling', () => {
  it('rejects expired tokens, tokens signed with another secret, and malformed headers', async () => {
    const { user } = await registerUser('Sam', 'sam@example.com');
    const claims = { sub: user.id, role: user.role };
    const expired = jwt.sign(claims, env.JWT_SECRET, { expiresIn: -1 });
    const wrongSecret = jwt.sign(claims, 'a-completely-different-secret');
    for (const header of [`Bearer ${expired}`, `Bearer ${wrongSecret}`, 'Basic abc123', 'Bearer']) {
      const res = await me(header);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    }
  });
});

describe('errorHandler (called directly)', () => {
  const run = (err) => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    jest.spyOn(console, 'error').mockImplementation(() => {});
    errorHandler(err, {}, res, jest.fn());
    console.error.mockRestore();
    return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0].error };
  };

  it('hides the message of an unexpected error behind INTERNAL_ERROR (500)', () => {
    const { status, body } = run(new Error('secret database password'));
    expect(status).toBe(500);
    expect(body.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(body)).not.toContain('secret');
  });

  it('maps a duplicate-key error to 409 DUPLICATE and keeps AppError details', () => {
    expect(run({ code: 11000 })).toMatchObject({ status: 409, body: { code: 'DUPLICATE' } });
    const app409 = run(new AppError(409, 'STATUS_CHANGED', 'moved'));
    expect(app409).toMatchObject({ status: 409, body: { code: 'STATUS_CHANGED' } });
  });
});

describe('cleanJson', () => {
  it('exposes id and hides _id, __v and the password hash', async () => {
    const user = await new User({ name: 'Sam', email: 's@example.com', passwordHash: 'x' }).save();
    const json = user.toJSON();
    expect(json.id).toBe(user._id.toString());
    expect(json).not.toHaveProperty('_id');
    expect(json).not.toHaveProperty('__v');
    expect(json).not.toHaveProperty('passwordHash');
  });
});
