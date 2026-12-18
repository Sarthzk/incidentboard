const { getSummary } = require('../services/statsService');

async function summary(req, res) {
  res.json({ data: await getSummary() });
}

module.exports = { summary };
