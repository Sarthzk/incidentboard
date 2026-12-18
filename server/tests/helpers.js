const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../src/app');

let mongod;

// Call in beforeAll / afterAll / afterEach of a test file that needs a database.
async function startDb() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}

async function stopDb() {
  await mongoose.disconnect();
  await mongod.stop();
}

async function clearDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

const app = createApp('http://localhost:5173');

// Registers a user through the real API and returns { token, user }.
async function registerUser(name, email) {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({ name, email, password: 'password123' });
  return res.body.data;
}

// Creates a service through the real API as the given admin.
async function createService(adminToken, ownerId, name = 'Payments API') {
  const res = await request(app)
    .post('/api/v1/services')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name, owner: ownerId });
  return res.body.data;
}

// Creates an incident through the real API as the given user. `extra` overrides defaults.
async function createIncident(user, serviceId, extra = {}) {
  const res = await request(app)
    .post('/api/v1/incidents')
    .set(authHeader(user))
    .send({ title: 'Checkout is failing', service: serviceId, severity: 'SEV2', ...extra });
  return res.body.data;
}

function authHeader(user) {
  return { Authorization: `Bearer ${user.token}` };
}

module.exports = {
  app,
  startDb,
  stopDb,
  clearDb,
  registerUser,
  createService,
  createIncident,
  authHeader,
};
