'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Boxes, IndianRupee, Plus, ShoppingCart, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from '@/components/admin-shell';
import { StatCard } from '@/components/stat-card';
import { LineChart } from '@/components/line-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAdminOrderEvents } from '@/hooks/use-order-events';
import { adminService, orderService } from '@/lib/services';
import { formatCurrency, formatDateTime, statusLabel } from '@/lib/utils';
import type { DashboardStats, Order, User } from '@/lib/types';

export default function AdminDashboardPage() {
  return (
    <AdminShell title="Admin Dashboard">
      <AdminDashboard />
    </AdminShell>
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
      setFeed((f) => [`New customer: ${u.name ?? u.email}`, ...f].slice(0, 12));
    }, []),
  });

  const chartData = (stats?.dailyOrders ?? []).map((d) => ({
    label: d.date,
    value: d.count,
  }));

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ShoppingCart} label="Total Orders" value={stats?.totalOrders ?? '—'} />
        <StatCard
          icon={IndianRupee}
          label="Revenue"
          value={stats ? formatCurrency(stats.revenue) : '—'}
        />
        <StatCard icon={Boxes} label="Vegetables" value={stats?.activeVegetables ?? '—'} trend="active" />
        <StatCard icon={Users} label="New Customers" value={stats?.newCustomers ?? '—'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Daily orders line chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daily orders</CardTitle>
          </CardHeader>
          <CardContent>
            <LineChart data={chartData} className="text-foreground" />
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

        {/* Recent activity feed */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Activity Feed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {feed.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Waiting for live events… new orders appear here instantly.
              </p>
            ) : (
              feed.map((line, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 rounded-md border-l-2 border-primary bg-accent/40 px-3 py-2 text-sm"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {line}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {stats && stats.lowStock.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Low stock alerts</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {stats.lowStock.map((v) => (
                <Badge key={v.id} variant="warning">
                  {v.name}: {v.stockQty} left
                </Badge>
              ))}
            </CardContent>
          </Card>
        ) : (
          <div />
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <Link href="/admin/inventory">
              <Button variant="outline" className="h-auto w-full flex-col gap-1 py-4">
                <Plus className="h-5 w-5" />
                <span className="text-xs">Add Vegetable</span>
              </Button>
            </Link>
            <Link href="/admin/orders">
              <Button variant="outline" className="h-auto w-full flex-col gap-1 py-4">
                <ShoppingCart className="h-5 w-5" />
                <span className="text-xs">View Orders</span>
              </Button>
            </Link>
            <Link href="/pos">
              <Button variant="outline" className="h-auto w-full flex-col gap-1 py-4">
                <IndianRupee className="h-5 w-5" />
                <span className="text-xs">New Sale (POS)</span>
              </Button>
            </Link>
            <Link href="/admin/customers">
              <Button variant="outline" className="h-auto w-full flex-col gap-1 py-4">
                <UserPlus className="h-5 w-5" />
                <span className="text-xs">Customers</span>
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
