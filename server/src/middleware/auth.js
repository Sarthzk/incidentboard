const AppError = require('../utils/AppError');
const { verifyToken } = require('../utils/token');
const User = require('../models/User');

// Reads "Authorization: Bearer <token>", checks it, and puts the user on req.user.
// The user is loaded from the database so a deleted user's token stops working.
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Missing or malformed Authorization header');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new AppError(401, 'UNAUTHORIZED', 'User no longer exists');
  req.user = user;
  next();
}

module.exports = requireAuth;
