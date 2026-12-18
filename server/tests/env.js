// Runs before every test file so config/env.js finds the variables it requires.
process.env.JWT_SECRET = 'test-secret-at-least-16-chars';
process.env.MONGODB_URI = 'mongodb://unused-in-tests';
