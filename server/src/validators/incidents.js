const { z } = require('zod');
const { objectId } = require('./common');
const { STATUSES } = require('../utils/incidentStatus');

const severity = z.enum(['SEV1', 'SEV2', 'SEV3', 'SEV4']);

const createBody = z.object({
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().max(2000).optional(),
  service: objectId,
  severity,
  assignee: objectId.nullable().optional(),
});

// Status is deliberately not editable here; it has its own route with the state machine.
const updateBody = createBody
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

const statusBody = z.object({ status: z.enum(STATUSES) });

const noteBody = z.object({ message: z.string().trim().min(1).max(1000) });

// Query strings arrive as text, so numbers are coerced. limit is capped at 50.
const listQuery = z.object({
  status: z.enum(STATUSES).optional(),
  severity: severity.optional(),
  service: objectId.optional(),
  assignee: objectId.optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

module.exports = { createBody, updateBody, statusBody, noteBody, listQuery };
