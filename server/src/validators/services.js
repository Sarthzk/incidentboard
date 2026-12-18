const { z } = require('zod');
const { objectId } = require('./common');

const createBody = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional(),
  owner: objectId,
  tier: z.enum(['critical', 'high', 'standard']).optional(),
});

const updateBody = createBody
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

module.exports = { createBody, updateBody };
