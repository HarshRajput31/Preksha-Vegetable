'use client';

import Link from 'next/link';
import { Bell, CheckCheck, ChevronLeft } from 'lucide-react';
import { CustomerShell } from '@/components/customer-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNotifications } from '@/hooks/use-notifications';
import { cn, formatDateTime } from '@/lib/utils';

export default function NotificationsPage() {
  return (
    <CustomerShell>
      <NotificationCenter />
    </CustomerShell>
  );
}

function NotificationCenter() {
  const { items, unread, markRead, markAllRead } = useNotifications();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="rounded-full p-1 hover:bg-accent">
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-xl font-bold">Notification Center</h1>
        </div>
        {unread > 0 && (
          <Button variant="ghost" size="sm" onClick={() => void markAllRead()}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      <p className="text-sm text-muted-foreground">Real-time updates</p>

      {items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
            <Bell className="h-8 w-8" />
            No notifications yet
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <Card
              key={n.id}
              onClick={() => void markRead(n.id)}
              className={cn('cursor-pointer transition-colors', !n.isRead && 'border-primary/40 bg-primary/5')}
            >
              <CardContent className="flex items-start gap-3 p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{n.title}</p>
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary" />}
                  </div>
                  {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDateTime(n.createdAt)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
