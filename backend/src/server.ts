import http from 'http';
import { createApp } from './app';
import { initSocketServer } from './socket/socket.server';
import { env } from './config/env';
import { logger } from './utils/logger';
import { prisma } from './config/prisma';

async function bootstrap(): Promise<void> {
  const app = createApp();
  const server = http.createServer(app);

  // Attach the Socket.IO realtime gateway to the same HTTP server.
  initSocketServer(server);

  server.listen(env.port, () => {
    logger.info(`FreshVeg API listening on http://localhost:${env.port}${env.apiPrefix}`);
    logger.info(`Socket.IO ready (origin: ${env.clientOrigin})`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    // Force-exit if not closed within 10s.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrap().catch((err) => {
  logger.error('Failed to start server', { error: err instanceof Error ? err.message : err });
  process.exit(1);
});
