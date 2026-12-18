// validate({ body, params, query }) checks each part of the request with a zod schema.
// Parsed values replace the raw ones, so unknown fields are stripped and types are coerced.
// A zod error is thrown to the central error handler, which turns it into a 400.
function validate(schemas) {
  return (req, res, next) => {
    if (schemas.body) req.body = schemas.body.parse(req.body);
    if (schemas.params) req.params = schemas.params.parse(req.params);
    // req.query is read-only in Express 5, so the parsed query goes on a new property.
    if (schemas.query) req.validQuery = schemas.query.parse(req.query);
    next();
  };
}

module.exports = validate;
