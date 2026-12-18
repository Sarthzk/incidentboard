const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /api/v1/health', () => {
  it('returns status ok', async () => {
    const res = await request(createApp('http://localhost:5173')).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
