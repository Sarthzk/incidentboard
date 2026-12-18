const { ZodError } = require('zod');
const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

// Every error in the app ends up here, so every error response has the same shape:
// { error: { code, message, details? } }
// Express recognises an error handler by its four arguments, so `next` must stay.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const { status, body } = describeError(err);
  if (status === 500) console.error(err);
  res.status(status).json({ error: body });
}

function describeError(err) {
  if (err instanceof AppError) {
    return {
      status: err.status,
      body: { code: err.code, message: err.message, details: err.details },
    };
  }
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return { status: 400, body: { code: 'VALIDATION_ERROR', message: 'Invalid request', details } };
  }
  if (err instanceof mongoose.Error.CastError) {
    return { status: 400, body: { code: 'INVALID_ID', message: `Invalid ${err.path}` } };
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return { status: 400, body: { code: 'VALIDATION_ERROR', message: err.message } };
  }
  if (err.code === 11000) {
    return { status: 409, body: { code: 'DUPLICATE', message: 'That value already exists' } };
  }
  if (err.type === 'entity.parse.failed') {
    return {
      status: 400,
      body: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' },
    };
  }
  // Never leak internals for unexpected errors; the real error is logged above.
  return { status: 500, body: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } };
}

module.exports = errorHandler;
