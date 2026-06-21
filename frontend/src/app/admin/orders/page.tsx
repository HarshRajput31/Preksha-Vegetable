'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, Mic, Camera, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { useAdminOrderEvents } from '@/hooks/use-order-events';
import { orderService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';
import { formatCurrency, formatDateTime, statusLabel } from '@/lib/utils';
import type { Order, OrderStatus, OrderType } from '@/lib/types';

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  SUBMITTED: 'VIEWED',
  VIEWED: 'APPROVED',
  APPROVED: 'PREPARING',
  PREPARING: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'DELIVERED',
};

const TYPE_ICON: Record<OrderType, React.ElementType> = {
  TEXT: FileText,
  VOICE: Mic,
  PHOTO: Camera,
};

export default function AdminOrdersPage() {
  return (
    <AppShell roles={['ADMIN', 'STAFF']}>
      <AdminOrders />
    </AppShell>
  );
}

function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    orderService
      .list({ pageSize: 100 })
      .then((res) => setOrders(res.items))
      .catch((e) => toast.error(apiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // New orders arrive instantly via Socket.IO.
  useAdminOrderEvents({
    onNewOrder: useCallback((o: Order) => {
      setOrders((prev) => [o, ...prev.filter((p) => p.id !== o.id)]);
      toast.success(`New order ${o.orderNumber}`);
    }, []),
  });

  const advance = async (order: Order, status: OrderStatus) => {
    setBusyId(order.id);
    try {
      const updated = await orderService.updateStatus(order.id, status);
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      toast.success(`Order ${updated.orderNumber} → ${statusLabel(status)}`);
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Order Management</h1>
      <div className="space-y-2">
        {orders.map((o) => {
          const Icon = TYPE_ICON[o.type];
          const next = NEXT_STATUS[o.status];
          return (
            <Card key={o.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-medium">{o.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {o.customer?.name ?? 'Customer'} · {formatDateTime(o.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="outline">{o.type}</Badge>
                  {o.total !== '0' && o.total !== '0.00' && (
                    <span className="text-sm font-semibold">{formatCurrency(o.total)}</span>
                  )}
                  <OrderStatusBadge status={o.status} />
                </div>

                <div className="flex items-center gap-2">
                  {next && (
                    <Button
                      size="sm"
                      disabled={busyId === o.id}
                      onClick={() => advance(o, next)}
                    >
                      {busyId === o.id && <Loader2 className="h-4 w-4 animate-spin" />}
                      Mark {statusLabel(next)}
                    </Button>
                  )}
                  {o.status !== 'DELIVERED' && o.status !== 'CANCELLED' && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === o.id}
                      onClick={() => advance(o, 'CANCELLED')}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
        {orders.length === 0 && <p className="text-muted-foreground">No orders yet.</p>}
      </div>
    </div>
  );
}
