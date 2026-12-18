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

module.exports = { app, startDb, stopDb, clearDb, registerUser };
