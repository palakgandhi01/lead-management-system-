const config = require('./config/env');
const { createApp } = require('./app');

const { app, db } = createApp({ dbPath: config.dbPath, seed: true });

const server = app.listen(config.port, () => {
  console.log(`LeadFlow CRM API listening on http://localhost:${config.port}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
