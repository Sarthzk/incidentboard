const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const healthRoutes = require('./routes/health');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const serviceRoutes = require('./routes/services');
const incidentRoutes = require('./routes/incidents');
const statsRoutes = require('./routes/stats');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

// The app is built here and exported without listening, so tests can use it directly.
function createApp(clientOrigin) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());
  if (process.env.NODE_ENV === 'development') app.use(morgan('dev'));

  app.use('/api/v1/health', healthRoutes);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/services', serviceRoutes);
  app.use('/api/v1/incidents', incidentRoutes);
  app.use('/api/v1/stats', statsRoutes);

  // Order matters: unknown routes fall through to notFound, and every error ends at errorHandler.
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
