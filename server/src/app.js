const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const healthRoutes = require('./routes/health');

// The app is built here and exported without listening, so tests can use it directly.
function createApp(clientOrigin) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());
  if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

  app.use('/api/v1/health', healthRoutes);
  return app;
}

module.exports = { createApp };
