const { z } = require('zod');

// A Mongo ObjectId is 24 hex characters. Checking here turns a bad id into a 400 instead of a 500.
const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

const idParams = z.object({ id: objectId });

module.exports = { objectId, idParams };
