'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { OrderTimeline } from '@/components/order-timeline';
import { useCustomerOrderEvents } from '@/hooks/use-order-events';
import { orderService } from '@/lib/services';
import { optimized } from '@/lib/cloudinary';
import { apiErrorMessage } from '@/lib/api';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import type { Order } from '@/lib/types';

export default function OrderDetailPage() {
  return (
    <AppShell roles={['CUSTOMER', 'STAFF', 'ADMIN']}>
      <OrderDetail />
    </AppShell>
  );
}

function OrderDetail() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    orderService
      .get(params.id)
      .then(setOrder)
      .catch((e) => toast.error(apiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  // Live update this order when its status changes.
  useCustomerOrderEvents(
    useCallback(
      (updated: Order) => {
        if (updated.id === params.id) setOrder(updated);
      },
      [params.id],
    ),
  );

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!order) return <p className="text-muted-foreground">Order not found.</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{order.orderNumber}</h1>
            <p className="text-sm text-muted-foreground">
              {order.type} order · {formatDateTime(order.createdAt)}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        {order.items.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {order.items.map((it) => (
                <div key={it.id} className="flex justify-between text-sm">
                  <span>
                    {it.nameSnapshot} × {it.quantity}
                  </span>
                  <span>{formatCurrency(it.lineTotal)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t pt-2 font-semibold">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {order.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{order.notes}</CardContent>
          </Card>
        )}

        {order.attachments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Attachments</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {order.attachments.map((a) =>
                a.kind === 'IMAGE' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={a.id}
                    src={optimized(a.url, { width: 320, crop: 'fill' })}
                    alt="attachment"
                    loading="lazy"
                    className="aspect-square w-full rounded-lg object-cover"
                  />
                ) : (
                  <audio key={a.id} controls src={a.url} className="col-span-full w-full" />
                ),
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Order tracking</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderTimeline tracking={order.tracking} current={order.status} />
        </CardContent>
      </Card>
    </div>
  );
}
