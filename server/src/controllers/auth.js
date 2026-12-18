const bcrypt = require('bcrypt');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/token');

const SALT_ROUNDS = 10;

async function register(req, res) {
  const { name, email, password } = req.body;

  if (await User.findOne({ email })) {
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
  }

  // The very first account becomes the admin; everyone after is an engineer.
  // (Two simultaneous first sign-ups could both become admin: a known limitation.)
  const isFirstUser = (await User.countDocuments()) === 0;
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: isFirstUser ? 'admin' : 'engineer',
  });

  res.status(201).json({ data: { token: signToken(user), user } });
}

async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));

  // Same message for "no such email" and "wrong password" so attackers can't probe for emails.
  if (!passwordOk) throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');

  res.json({ data: { token: signToken(user), user } });
}

function me(req, res) {
  res.json({ data: req.user });
}

module.exports = { register, login, me };
