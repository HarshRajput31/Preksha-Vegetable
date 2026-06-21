'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { SOCKET_EVENTS } from '@/lib/socket';
import { useSocket } from '@/providers/socket-provider';
import { useAuth } from '@/providers/auth-provider';
import type { AppNotification } from '@/lib/types';

/**
 * Fetches the user's notifications and keeps them live via Socket.IO.
 * The notification *UI* is unchanged; this only feeds it data.
 */
export function useNotifications() {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<{ items: AppNotification[]; unread: number }>(
        '/notifications',
      );
      setItems(data.items);
      setUnread(data.unread);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  // Live: prepend new notifications pushed over the socket.
  useEffect(() => {
    if (!socket) return;
    const onNew = (n: AppNotification) => {
      setItems((prev) => [n, ...prev].slice(0, 50));
      setUnread((c) => c + 1);
      toast(n.title, { description: n.body ?? undefined });
    };
    socket.on(SOCKET_EVENTS.NEW_NOTIFICATION, onNew);
    return () => {
      socket.off(SOCKET_EVENTS.NEW_NOTIFICATION, onNew);
    };
  }, [socket]);

  const markRead = useCallback(async (id: string) => {
    await api.post(`/notifications/${id}/read`);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnread((c) => Math.max(0, c - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    await api.post('/notifications/read-all');
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
  }, []);

  return { items, unread, loading, markRead, markAllRead, reload: load };
}
