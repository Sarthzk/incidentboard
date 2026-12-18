const jwt = require('jsonwebtoken');
const env = require('../config/env');

// The token holds only the user id (sub) and role. Everything else is looked up per request.
function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: '1d' });
}

// Throws if the token is expired, tampered with, or signed with another secret.
function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}

module.exports = { signToken, verifyToken };
