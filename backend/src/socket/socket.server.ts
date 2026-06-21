import type { Server as HttpServer } from 'http';
import { Server as IOServer, Socket } from 'socket.io';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { socketAuthMiddleware } from './socket.middleware';
import { ROOMS, SOCKET_EVENTS, SocketEvent } from './socket.events';

let io: IOServer | null = null;

/** Initialize the Socket.IO server and wire up auth + room joining. */
export function initSocketServer(httpServer: HttpServer): IOServer {
  io = new IOServer(httpServer, {
    cors: { origin: env.clientOrigin, credentials: true },
    // Allow polling fallback then upgrade; keeps a single reusable connection.
    transports: ['websocket', 'polling'],
    pingTimeout: 25000,
    pingInterval: 20000,
  });

  io.use(socketAuthMiddleware);

  io.on('connection', (socket: Socket) => {
    const auth = socket.auth;
    if (!auth) {
      socket.disconnect(true);
      return;
    }

    // Every user joins their personal room.
    socket.join(ROOMS.customer(auth.userId));

    // Staff/Admin additionally join the shared admin room.
    if (auth.role === Role.ADMIN || auth.role === Role.STAFF) {
      socket.join(ROOMS.admin);
    }

    logger.info('Socket connected', { id: socket.id, userId: auth.userId, role: auth.role });

    socket.emit(SOCKET_EVENTS.CONNECTED, {
      userId: auth.userId,
      role: auth.role,
      rooms: Array.from(socket.rooms),
    });

    socket.on('disconnect', (reason) => {
      logger.info('Socket disconnected', { id: socket.id, userId: auth.userId, reason });
    });
  });

  logger.info('Socket.IO server initialized');
  return io;
}

export function getIO(): IOServer {
  if (!io) throw new Error('Socket.IO server not initialized');
  return io;
}

// ───────────────────── Emit helpers ─────────────────────

/** Emit an event to the admin room. */
export function emitToAdmins(event: SocketEvent, payload: unknown): void {
  if (!io) return;
  io.to(ROOMS.admin).emit(event, payload);
}

/** Emit an event to a specific customer's room. */
export function emitToCustomer(userId: string, event: SocketEvent, payload: unknown): void {
  if (!io) return;
  io.to(ROOMS.customer(userId)).emit(event, payload);
}
