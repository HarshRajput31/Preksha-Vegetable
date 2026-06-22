'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Camera, ChevronRight, Mic, Search } from 'lucide-react';
import { toast } from 'sonner';
import { CustomerShell } from '@/components/customer-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { VegetableCard } from '@/components/vegetable-card';
import { useAuth } from '@/providers/auth-provider';
import { useNotifications } from '@/hooks/use-notifications';
import { useCustomerOrderEvents } from '@/hooks/use-order-events';
import { orderService, vegetableService } from '@/lib/services';
import { useCart } from '@/lib/cart-store';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import type { Order, Vegetable } from '@/lib/types';

export default function DashboardPage() {
  return (
    <CustomerShell roles={['CUSTOMER']}>
      <CustomerHome />
    </CustomerShell>
  );
}

function CustomerHome() {
  const { user } = useAuth();
  const cart = useCart();
  const { unread } = useNotifications();
  const [recent, setRecent] = useState<Order[]>([]);
  const [available, setAvailable] = useState<Vegetable[]>([]);

  const load = useCallback(() => {
    orderService
      .mySummary()
      .then((s) => setRecent(s.recentOrders))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
    vegetableService
      .list({ active: true, pageSize: 6 })
      .then((res) => setAvailable(res.items))
      .catch(() => undefined);
  }, [load]);

  useCustomerOrderEvents(
    useCallback(
      (o: Order) => {
        toast.info(`Order ${o.orderNumber} is now ${o.status.replace(/_/g, ' ')}`);
        load();
      },
      [load],
    ),
  );

  const initials = user?.name
    ? user.name.split(' ').map((p) => p[0]).slice(0, 2).join('')
    : 'U';

  return (
    <div className="space-y-6">
      {/* Greeting header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Good Morning,</p>
          <h1 className="text-2xl font-bold">{user?.name?.split(' ')[0]}!</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-secondary"
          >
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
          <Link href="/profile">
            <Avatar className="h-10 w-10">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </Link>
        </div>
      </div>

      {/* Search */}
      <Link
        href="/catalog"
        className="flex items-center gap-2 rounded-xl border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground"
      >
        <Search className="h-4 w-4" /> Search fresh vegetables…
      </Link>

      {/* Quick order modes */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: Search, label: 'Browse', href: '/catalog' },
          { icon: Mic, label: 'Voice', href: '/order/voice' },
          { icon: Camera, label: 'Photo', href: '/order/photo' },
        ].map((m) => (
          <Link key={m.label} href={m.href}>
            <Card className="transition-shadow hover:shadow-md">
              <CardContent className="flex flex-col items-center gap-1.5 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <m.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium">{m.label}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
        </div>

      {/* Available */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Available</h2>
          <Link href="/catalog" className="flex items-center text-xs font-medium text-primary">
            View all <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {available.slice(0, 4).map((v) => (
            <VegetableCard key={v.id} vegetable={v} onAdd={(veg) => cart.add(veg)} />
          ))}
        </div>
      </section>

      {/* Recent orders */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Recent Orders</h2>
          <Link href="/orders" className="flex items-center text-xs font-medium text-primary">
            View all <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="space-y-2">
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders yet — place your first one!</p>
          ) : (
            recent.map((o) => (
              <Link key={o.id} href={`/orders/${o.id}`}>
                <Card className="transition-colors hover:bg-accent">
                  <CardContent className="flex items-center justify-between p-3">
                    <div>
                      <p className="text-sm font-medium">{o.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {o.total !== '0' && o.total !== '0.00' && (
                        <span className="text-sm font-semibold">{formatCurrency(o.total)}</span>
                      )}
                      <OrderStatusBadge status={o.status} />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
