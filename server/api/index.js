// Vercel entry point: runs the same Express app as a serverless function.
// The database connection is created once and reused while the function stays warm.
const env = require('../src/config/env');
const { connectDb } = require('../src/config/db');
const { createApp } = require('../src/app');

const app = createApp(env.CLIENT_ORIGIN);
let connecting;

module.exports = async (req, res) => {
  connecting ||= connectDb(env.MONGODB_URI);
  try {
    await connecting;
  } catch (err) {
    connecting = null; // try again on the next request
    console.error('Database connection failed:', err.message);
    return res
      .status(503)
      .json({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable' } });
  }
  return app(req, res);
};
