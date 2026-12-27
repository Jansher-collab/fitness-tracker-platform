import http from 'http';
import { app } from './app';
import { ENV, validateEnv } from './config/env';
import { connectDatabase, disconnectDatabase } from './database/mongodb';
import { initDatabaseIndexes } from './database/indexes';
import { seedAdminUser } from './database/seedAdmin';
import { seedUserInitialData } from './database/seedUserInitialData';
import { seedAdminInitialData } from './database/seedAdminInitialData';
import { initializeSockets } from './sockets/socket';
import { logger } from './utils/logger';

export async function bootstrap() {
  validateEnv();
  await connectDatabase();
  await initDatabaseIndexes();
  await seedAdminUser();

  if (ENV.SEED_DEMO_DATA) {
    await seedUserInitialData();
    await seedAdminInitialData();
  } else {
    logger.info('[Seeding] Demo data seeding is disabled (SEED_DEMO_DATA=false).');
  }

  const server = http.createServer(app);
  const io = initializeSockets(server);

  server.listen(ENV.PORT, () => {
    logger.info(`[Server] Fitness Tracker Platform running on port ${ENV.PORT} (${ENV.NODE_ENV})`);
    logger.info(`[Server] Client Origin: ${ENV.CLIENT_URL}`);
  });

  let shuttingDown = false;

  const shutdown = async (signal: string) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    logger.info(`[Server] Received ${signal}. Shutting down gracefully...`);

    const forceExitTimer = setTimeout(() => {
      logger.error('[Server] Graceful shutdown timed out; forcing exit.');
      process.exit(1);
    }, 15000);
    forceExitTimer.unref();

    try {
      await new Promise<void>((resolve) => {
        io.close(() => resolve());
      });
      logger.info('[Server] Socket.IO server closed');

      await disconnectDatabase();
      clearTimeout(forceExitTimer);
      logger.info('[Server] Graceful shutdown complete');
      process.exit(0);
    } catch (error) {
      clearTimeout(forceExitTimer);
      logger.error('[Server] Graceful shutdown failed:', error);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

if (process.env.NODE_ENV !== 'test') {
  bootstrap().catch((err) => {
    logger.error('[Server] Fatal startup error:', err);
    process.exit(1);
  });
}
