// Used as the toJSON transform on every model: exposes a plain string `id`,
// drops Mongo's `_id` and `__v`, and removes the password hash if present.
function cleanJson(doc, ret) {
  ret.id = ret._id.toString();
  delete ret._id;
  delete ret.__v;
  delete ret.passwordHash;
  return ret;
}

module.exports = cleanJson;
