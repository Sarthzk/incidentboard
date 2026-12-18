const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { connectDb } = require('../src/config/db');

// Proves tests can run against a real (in-memory) MongoDB, which later suites rely on.
describe('database connection', () => {
  let mongod;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDb(mongod.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  it('connects to MongoDB', () => {
    expect(mongoose.connection.readyState).toBe(1);
  });
});
