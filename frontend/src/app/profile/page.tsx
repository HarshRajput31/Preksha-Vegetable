'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, LogOut, Mail, MapPin, Phone } from 'lucide-react';
import { CustomerShell } from '@/components/customer-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { useAuth } from '@/providers/auth-provider';
import { orderService } from '@/lib/services';
import { formatDateTime, statusLabel } from '@/lib/utils';
import type { Order } from '@/lib/types';

export default function ProfilePage() {
  return (
    <CustomerShell>
      <Profile />
    </CustomerShell>
  );
}

function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);

  const load = useCallback(() => {
    orderService
      .list({ pageSize: 5 })
      .then((res) => setOrders(res.items))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!user) return null;
  const initials = user.name.split(' ').map((p) => p[0]).slice(0, 2).join('');

  // Build a simple activity timeline from recent order tracking events.
  const activity = orders
    .flatMap((o) =>
      o.tracking.map((t) => ({
        id: t.id,
        label: `${o.orderNumber} · ${statusLabel(t.status)}`,
        at: t.createdAt,
      })),
    )
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 6);

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold">Customer Profile</h1>

      {/* Identity card */}
      <Card>
        <CardContent className="flex flex-col items-center gap-2 p-6 text-center">
          <Avatar className="h-20 w-20">
            <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-lg font-bold">{user.name}</p>
            <Badge variant="secondary" className="mt-1">
              {user.role}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Contact info */}
      <Card>
        <CardContent className="divide-y p-0">
          <Row icon={Mail} label="Email" value={user.email} />
          <Row icon={Phone} label="Phone" value={user.phone ?? '—'} />
          <Row icon={MapPin} label="Address" value={user.address ?? '—'} />
        </CardContent>
      </Card>

      {/* Order history */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">Order history (last 5)</h2>
          <Link href="/orders" className="flex items-center text-xs font-medium text-primary">
            View all <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <Card>
          <CardContent className="divide-y p-0">
            {orders.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              orders.map((o) => (
                <Link
                  key={o.id}
                  href={`/orders/${o.id}`}
                  className="flex items-center justify-between p-3 hover:bg-accent"
                >
                  <div>
                    <p className="text-sm font-medium">{o.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</p>
                  </div>
                  <OrderStatusBadge status={o.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      {/* Activity timeline */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted-foreground">Activity Timeline</h2>
        <Card>
          <CardContent className="p-4">
            {activity.length === 0 ? (
              <p className="text-sm text-muted-foreground">No activity yet.</p>
            ) : (
              <ol className="space-y-4">
                {activity.map((a, i) => (
                  <li key={a.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                      {i < activity.length - 1 && <span className="mt-1 h-8 w-0.5 bg-border" />}
                    </div>
                    <div className="-mt-1">
                      <p className="text-sm font-medium">{a.label}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(a.at)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </section>

      <Button
        variant="outline"
        className="w-full"
        onClick={() => void logout().then(() => router.push('/'))}
      >
        <LogOut className="h-4 w-4" /> Log out
      </Button>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 p-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}
