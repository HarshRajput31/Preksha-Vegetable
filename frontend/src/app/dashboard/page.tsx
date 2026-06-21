'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Camera, Mic, ShoppingBasket } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { useAuth } from '@/providers/auth-provider';
import { useCustomerOrderEvents } from '@/hooks/use-order-events';
import { orderService } from '@/lib/services';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import type { Order } from '@/lib/types';

export default function DashboardPage() {
  return (
    <AppShell roles={['CUSTOMER']}>
      <CustomerDashboard />
    </AppShell>
  );
}

function CustomerDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<{
    totalOrders: number;
    activeOrders: number;
    recentOrders: Order[];
  }>({ totalOrders: 0, activeOrders: 0, recentOrders: [] });

  const load = useCallback(() => {
    orderService
      .mySummary()
      .then(setSummary)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Live refresh when any of the customer's orders change status.
  useCustomerOrderEvents(
    useCallback(
      (order: Order) => {
        toast.info(`Order ${order.orderNumber} is now ${order.status.replace(/_/g, ' ')}`);
        load();
      },
      [load],
    ),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Good day, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-muted-foreground">Here is what is fresh and what is on the way.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total orders" value={summary.totalOrders} />
        <StatCard label="Active orders" value={summary.activeOrders} />
        <Card>
          <CardContent className="flex flex-col gap-2 p-5">
            <p className="text-sm text-muted-foreground">Quick order</p>
            <div className="flex gap-2">
              <Link href="/catalog" className="flex-1">
                <Button variant="outline" size="sm" className="w-full">
                  <ShoppingBasket className="h-4 w-4" /> Browse
                </Button>
              </Link>
              <Link href="/order/voice">
                <Button variant="outline" size="icon">
                  <Mic className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/order/photo">
                <Button variant="outline" size="icon">
                  <Camera className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent orders</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {summary.recentOrders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No orders yet — place your first one!</p>
          ) : (
            summary.recentOrders.map((o) => (
              <Link
                key={o.id}
                href={`/orders/${o.id}`}
                className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-accent"
              >
                <div>
                  <p className="font-medium">{o.orderNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.type} · {formatDateTime(o.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">{formatCurrency(o.total)}</span>
                  <OrderStatusBadge status={o.status} />
                </div>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-3xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}
