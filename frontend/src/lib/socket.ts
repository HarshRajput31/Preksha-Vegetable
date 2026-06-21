import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:4000';

let socket: Socket | null = null;

/**
 * Returns a singleton Socket.IO client (connection reuse). The JWT access token
 * is sent in the handshake auth payload; reconnection is automatic with backoff.
 */
export function getSocket(token: string): Socket {
  if (socket) {
    // Update token + reconnect if it changed.
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    autoConnect: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 8000,
    timeout: 10000,
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/** Canonical event names (mirror of backend socket.events). */
export const SOCKET_EVENTS = {
  NEW_ORDER: 'newOrder',
  NEW_TEXT_ORDER: 'newTextOrder',
  NEW_VOICE_ORDER: 'newVoiceOrder',
  NEW_PHOTO_ORDER: 'newPhotoOrder',
  NEW_CUSTOMER_REGISTRATION: 'newCustomerRegistration',
  ORDER_VIEWED: 'orderViewed',
  VOICE_REVIEWED: 'voiceReviewed',
  PHOTO_REVIEWED: 'photoReviewed',
  ORDER_APPROVED: 'orderApproved',
  ORDER_PREPARING: 'orderPreparing',
  OUT_FOR_DELIVERY: 'outForDelivery',
  ORDER_DELIVERED: 'orderDelivered',
  NEW_NOTIFICATION: 'newNotification',
  CONNECTED: 'connected',
} as const;
