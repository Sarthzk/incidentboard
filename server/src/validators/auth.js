const { z } = require('zod');

// Max 72 because bcrypt ignores everything after 72 bytes.
const password = z.string().min(8, 'Password must be at least 8 characters').max(72);

const registerBody = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().email(),
  password,
});

const loginBody = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

module.exports = { registerBody, loginBody };
