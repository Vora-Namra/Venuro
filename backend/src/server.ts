import 'dotenv/config';
import { createApp } from './app';
import { getConfig } from './config/env';
import { logger } from './shared/logger';
import { createPrismaClient } from './shared/prisma';

const config = getConfig();
const prisma = createPrismaClient(config.DATABASE_URL);
const app = createApp({ config, prisma });

const server = app.listen(config.PORT, () => {
  logger.info({ port: config.PORT, env: config.NODE_ENV }, 'Venuro API server listening');
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, 'Graceful shutdown initiated');
  server.close(async () => {
    try {
      await prisma.$disconnect();
      logger.info('Database connections closed cleanly');
      process.exit(0);
    } catch (err) {
      logger.error({ err }, 'Error closing database connections');
      process.exit(1);
    }
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
