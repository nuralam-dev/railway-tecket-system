import { createServer } from 'node:http';
import { app } from './app.js';
import { env } from './config/env.js';
import { closeDatabase, connectDatabase } from './config/database.js';
import { ensureAuthIndexes } from './modules/identity/index.js';

const server = createServer(app);
let shuttingDown = false;

async function shutdown(exitCode: number): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info('Shutting down.');

  const deadline = setTimeout(() => {
    console.error('Shutdown deadline exceeded.');
    server.closeAllConnections();
    process.exit(1);
  }, 10_000);
  deadline.unref();

  try {
    if (server.listening) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    }
    await closeDatabase();
  } catch {
    console.error('Resource cleanup failed.');
    exitCode = 1;
  }

  clearTimeout(deadline);
  process.exit(exitCode);
}

process.on('SIGINT', () => void shutdown(0));
process.on('SIGTERM', () => void shutdown(0));
process.on('uncaughtException', () => {
  console.error('Unexpected process failure.');
  void shutdown(1);
});
process.on('unhandledRejection', () => {
  console.error('Unhandled asynchronous failure.');
  void shutdown(1);
});

server.on('error', () => {
  console.error('HTTP server failed.');
  void shutdown(1);
});

async function start(): Promise<void> {
  if (env.MONGODB_URI) {
    await connectDatabase(env.MONGODB_URI, env.MONGODB_DB_NAME);
    await ensureAuthIndexes();
    console.info('MongoDB replica-set connection verified.');
  } else {
    console.warn('MongoDB configuration unavailable; database connectivity unverified.');
  }

  if (shuttingDown) return;
  server.listen(env.PORT, () => console.info(`HTTP server listening on port ${env.PORT}.`));
}

start().catch(() => {
  console.error('Startup failed; check database configuration and availability.');
  void shutdown(1);
});
