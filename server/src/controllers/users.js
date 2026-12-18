const User = require('../models/User');

// Used for the assignee dropdown. passwordHash is hidden by User's toJSON.
async function list(req, res) {
  const users = await User.find().sort('name');
  res.json({ data: users });
}

module.exports = { list };
