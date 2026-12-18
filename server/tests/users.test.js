const request = require('supertest');
const { app, startDb, stopDb, clearDb, registerUser, authHeader } = require('./helpers');

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

describe('GET /users', () => {
  it('requires a token', async () => {
    const res = await request(app).get('/api/v1/users');
    expect(res.status).toBe(401);
  });

  it('lists all users without password hashes', async () => {
    const admin = await registerUser('Zed', 'zed@example.com');
    await registerUser('Amy', 'amy@example.com');
    const res = await request(app).get('/api/v1/users').set(authHeader(admin));
    expect(res.status).toBe(200);
    expect(res.body.data.map((u) => u.name)).toEqual(['Amy', 'Zed']);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash/);
  });
});
