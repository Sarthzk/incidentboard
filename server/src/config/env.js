const { z } = require('zod');

// Read and check environment variables once, so a missing value fails at startup
// instead of causing a confusing error later.
const schema = z.object({
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  NODE_ENV: z.string().default('development'),
});

module.exports = schema.parse(process.env);
