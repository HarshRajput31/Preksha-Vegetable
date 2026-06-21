import { Socket } from 'socket.io';
import { ExtendedError } from 'socket.io/dist/namespace';
import { Role } from '@prisma/client';
import { verifyAccessToken } from '../utils/jwt';
import { logger } from '../utils/logger';

export interface SocketAuth {
  userId: string;
  role: Role;
  email: string;
}

declare module 'socket.io' {
  interface Socket {
    auth?: SocketAuth;
  }
}

/** Reads the JWT from handshake auth, Authorization header, or query. */
function getToken(socket: Socket): string | null {
  const fromAuth = socket.handshake.auth?.token as string | undefined;
  if (fromAuth) return fromAuth.replace(/^Bearer\s+/i, '');
  const header = socket.handshake.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  const q = socket.handshake.query?.token;
  if (typeof q === 'string') return q;
  return null;
}

/** Authenticates a socket connection with the JWT access token. */
export function socketAuthMiddleware(
  socket: Socket,
  next: (err?: ExtendedError) => void,
): void {
  const token = getToken(socket);
  if (!token) {
    next(new Error('UNAUTHORIZED: missing token'));
    return;
  }
  try {
    const payload = verifyAccessToken(token);
    socket.auth = { userId: payload.sub, role: payload.role, email: payload.email };
    next();
  } catch {
    logger.warn('Rejected socket connection: invalid token', { id: socket.id });
    next(new Error('UNAUTHORIZED: invalid token'));
  }
}
