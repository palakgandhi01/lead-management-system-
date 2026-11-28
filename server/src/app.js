const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const { createDatabase } = require('./db/database');
const { createAuthMiddleware } = require('./middleware/auth');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { createAuthRoutes } = require('./routes/authRoutes');
const { createLeadRoutes } = require('./routes/leadRoutes');

function createApp({ dbPath = config.dbPath, seed = true } = {}) {
  const db = createDatabase(dbPath, { seed });
  const app = express();
  const requireAuth = createAuthMiddleware(db);

  app.use(
    cors({
      origin: config.corsOrigin === '*' ? true : config.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      data: {
        status: 'ok',
        service: 'leadflow-crm-api',
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.use('/api/auth', createAuthRoutes(db, requireAuth));
  app.use('/api/leads', requireAuth, createLeadRoutes(db));

  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, db };
}

module.exports = { createApp };
