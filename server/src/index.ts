import { env } from './config/env.js';
import { db } from './db/connection.js';
import { createApp } from './app.js';

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.log(`[api] ABATTI Estoque rodando em http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
