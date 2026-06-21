'use client';

import { useEffect } from 'react';
import { SOCKET_EVENTS } from '@/lib/socket';
import { useSocket } from '@/providers/socket-provider';
import type { Order, User } from '@/lib/types';

interface AdminHandlers {
  onNewOrder?: (order: Order) => void;
  onNewVoiceOrder?: (order: Order) => void;
  onNewPhotoOrder?: (order: Order) => void;
  onNewCustomer?: (user: Partial<User>) => void;
}

/** Admin/staff realtime feed: new orders + registrations. */
export function useAdminOrderEvents(handlers: AdminHandlers): void {
  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    const { onNewOrder, onNewVoiceOrder, onNewPhotoOrder, onNewCustomer } = handlers;
    if (onNewOrder) socket.on(SOCKET_EVENTS.NEW_ORDER, onNewOrder);
    if (onNewVoiceOrder) socket.on(SOCKET_EVENTS.NEW_VOICE_ORDER, onNewVoiceOrder);
    if (onNewPhotoOrder) socket.on(SOCKET_EVENTS.NEW_PHOTO_ORDER, onNewPhotoOrder);
    if (onNewCustomer) socket.on(SOCKET_EVENTS.NEW_CUSTOMER_REGISTRATION, onNewCustomer);
    return () => {
      if (onNewOrder) socket.off(SOCKET_EVENTS.NEW_ORDER, onNewOrder);
      if (onNewVoiceOrder) socket.off(SOCKET_EVENTS.NEW_VOICE_ORDER, onNewVoiceOrder);
      if (onNewPhotoOrder) socket.off(SOCKET_EVENTS.NEW_PHOTO_ORDER, onNewPhotoOrder);
      if (onNewCustomer) socket.off(SOCKET_EVENTS.NEW_CUSTOMER_REGISTRATION, onNewCustomer);
    };
  }, [socket, handlers]);
}

const CUSTOMER_STATUS_EVENTS = [
  SOCKET_EVENTS.ORDER_VIEWED,
  SOCKET_EVENTS.VOICE_REVIEWED,
  SOCKET_EVENTS.PHOTO_REVIEWED,
  SOCKET_EVENTS.ORDER_APPROVED,
  SOCKET_EVENTS.ORDER_PREPARING,
  SOCKET_EVENTS.OUT_FOR_DELIVERY,
  SOCKET_EVENTS.ORDER_DELIVERED,
];

/** Customer realtime feed: any status change to one of their orders. */
export function useCustomerOrderEvents(onUpdate: (order: Order) => void): void {
  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    CUSTOMER_STATUS_EVENTS.forEach((evt) => socket.on(evt, onUpdate));
    return () => {
      CUSTOMER_STATUS_EVENTS.forEach((evt) => socket.off(evt, onUpdate));
    };
  }, [socket, onUpdate]);
}
