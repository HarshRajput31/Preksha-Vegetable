/** Canonical Socket.IO event + room names shared across the backend. */

export const SOCKET_EVENTS = {
  // Admin-bound
  NEW_ORDER: 'newOrder',
  NEW_TEXT_ORDER: 'newTextOrder',
  NEW_VOICE_ORDER: 'newVoiceOrder',
  NEW_PHOTO_ORDER: 'newPhotoOrder',
  NEW_CUSTOMER_REGISTRATION: 'newCustomerRegistration',

  // Customer-bound
  ORDER_VIEWED: 'orderViewed',
  VOICE_REVIEWED: 'voiceReviewed',
  PHOTO_REVIEWED: 'photoReviewed',
  ORDER_APPROVED: 'orderApproved',
  ORDER_PREPARING: 'orderPreparing',
  OUT_FOR_DELIVERY: 'outForDelivery',
  ORDER_DELIVERED: 'orderDelivered',
  NEW_NOTIFICATION: 'newNotification',

  // Connection lifecycle
  CONNECTED: 'connected',
} as const;

export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];

export const ROOMS = {
  admin: 'admin_room',
  customer: (userId: string) => `customer_${userId}`,
} as const;

/** Maps an OrderStatus to the customer-facing socket event. */
export const STATUS_EVENT_MAP: Record<string, SocketEvent> = {
  VIEWED: SOCKET_EVENTS.ORDER_VIEWED,
  APPROVED: SOCKET_EVENTS.ORDER_APPROVED,
  PREPARING: SOCKET_EVENTS.ORDER_PREPARING,
  OUT_FOR_DELIVERY: SOCKET_EVENTS.OUT_FOR_DELIVERY,
  DELIVERED: SOCKET_EVENTS.ORDER_DELIVERED,
};
