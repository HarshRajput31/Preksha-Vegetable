import { Notification } from '@prisma/client';
import { prisma } from '../config/prisma';
import { emitToCustomer } from '../socket/socket.server';
import { SOCKET_EVENTS } from '../socket/socket.events';

interface CreateNotificationInput {
  userId: string;
  type: string;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
}

/**
 * Persist a notification and push it to the user in realtime.
 * The notification UI is unchanged; only the delivery mechanism is Socket.IO.
 */
export async function createNotification(
  input: CreateNotificationInput,
): Promise<Notification> {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      data: input.data as object | undefined,
    },
  });

  emitToCustomer(input.userId, SOCKET_EVENTS.NEW_NOTIFICATION, notification);
  return notification;
}

export async function listNotifications(
  userId: string,
  opts: { unreadOnly?: boolean; take?: number } = {},
): Promise<Notification[]> {
  return prisma.notification.findMany({
    where: { userId, ...(opts.unreadOnly ? { isRead: false } : {}) },
    orderBy: { createdAt: 'desc' },
    take: opts.take ?? 50,
  });
}

export async function countUnread(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

export async function markRead(userId: string, id: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead: true },
  });
}

export async function markAllRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}
