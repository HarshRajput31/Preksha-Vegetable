'use client';

import { useCallback, useEffect, useState } from 'react';
import { Boxes, IndianRupee, ShoppingCart, Users } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAdminOrderEvents } from '@/hooks/use-order-events';
import { adminService, orderService } from '@/lib/services';
import { formatCurrency, formatDateTime, statusLabel } from '@/lib/utils';
import type { DashboardStats, Order, User } from '@/lib/types';

export default function AdminDashboardPage() {
  return (
    <AppShell roles={['ADMIN', 'STAFF']}>
      <AdminDashboard />
    </AppShell>
  );
}

function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [feed, setFeed] = useState<string[]>([]);

  const load = useCallback(() => {
    adminService
      .dashboard()
      .then(setStats)
      .catch((e) => toast.error(e?.message ?? 'Failed to load dashboard'));
  }, []);

  useEffect(() => {
    load();
    // Seed the activity feed with the most recent orders so it isn't empty on load.
    orderService
      .list({ pageSize: 8 })
      .then((res) =>
        setFeed(
          res.items.map(
            (o) =>
              `${o.type.charAt(0) + o.type.slice(1).toLowerCase()} order ${o.orderNumber} · ${formatDateTime(
                o.createdAt,
              )}`,
          ),
        ),
      )
      .catch(() => undefined);
  }, [load]);

  // Realtime activity feed: new orders + registrations push to admins instantly.
  useAdminOrderEvents({
    onNewOrder: useCallback(
      (o: Order) => {
        setFeed((f) => [`New ${o.type.toLowerCase()} order ${o.orderNumber}`, ...f].slice(0, 12));
        toast.success(`New order ${o.orderNumber}`);
        load();
      },
      [load],
    ),
    onNewCustomer: useCallback((u: Partial<User>) => {
      setFeed((f) => [`New customer registered: ${u.name ?? u.email}`, ...f].slice(0, 12));
    }, []),
  });

  const maxDaily = Math.max(1, ...(stats?.dailyOrders.map((d) => d.count) ?? [1]));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={ShoppingCart} label="Total Orders" value={String(stats?.totalOrders ?? '—')} />
        <Stat
          icon={IndianRupee}
          label="Revenue"
          value={stats ? formatCurrency(stats.revenue) : '—'}
        />
        <Stat icon={Boxes} label="Active Vegetables" value={String(stats?.activeVegetables ?? '—')} />
        <Stat icon={Users} label="New Customers (30d)" value={String(stats?.newCustomers ?? '—')} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle>Daily orders (30 days)</CardTitle>
          </CardHeader>
          <CardContent>
            {stats && stats.dailyOrders.length > 0 ? (
              <div className="flex h-48 items-end gap-1">
                {stats.dailyOrders.map((d) => (
                  <div
                    key={d.date}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                    title={`${d.date}: ${d.count}`}
                  >
                    <span className="text-[10px] text-muted-foreground">{d.count}</span>
                    <div
                      className="w-full min-h-[4px] rounded-t bg-primary/80"
                      style={{ height: `${Math.max(4, (d.count / maxDaily) * 100)}%` }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No order data yet.</p>
            )}
            {stats && (
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(stats.ordersByStatus).map(([s, n]) => (
                  <Badge key={s} variant="secondary">
                    {statusLabel(s)}: {n}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity feed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {feed.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Waiting for live events… new orders appear here instantly.
              </p>
            ) : (
              feed.map((line, i) => (
                <div key={i} className="rounded-md border-l-2 border-primary bg-accent/40 px-3 py-2 text-sm">
                  {line}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {stats && stats.lowStock.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Low stock alerts</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {stats.lowStock.map((v) => (
              <Badge key={v.id} variant="warning">
                {v.name}: {v.stockQty} left
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
