'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Clock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { CustomerShell } from '@/components/customer-shell';
import { Card, CardContent } from '@/components/ui/card';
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
    <CustomerShell>
      <OrderDetail />
    </CustomerShell>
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
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link href="/orders" className="rounded-full p-1 hover:bg-accent">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold">Order Tracking</h1>
      </div>

      <Card>
        <CardContent className="flex items-center justify-between p-4">
          <div>
            <p className="font-semibold">{order.orderNumber}</p>
            <p className="text-xs text-muted-foreground">
              {order.type} · {formatDateTime(order.createdAt)}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </CardContent>
      </Card>

      {/* Amazon-style timeline */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Amazon-style timeline</h2>
        <Card>
          <CardContent className="p-5">
            <OrderTimeline tracking={order.tracking} current={order.status} />
          </CardContent>
        </Card>
      </section>

      {order.items.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">Items</h2>
          <Card>
            <CardContent className="space-y-2 p-4">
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
        </section>
      )}

      {order.attachments.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-muted-foreground">Attachments</h2>
          <div className="grid grid-cols-3 gap-2">
            {order.attachments.map((a) =>
              a.kind === 'IMAGE' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={a.id}
                  src={optimized(a.url, { width: 240, crop: 'fill' })}
                  alt="attachment"
                  loading="lazy"
                  className="aspect-square w-full rounded-lg object-cover"
                />
              ) : (
                <audio key={a.id} controls src={a.url} className="col-span-3 w-full" />
              ),
            )}
          </div>
        </section>
      )}

      {order.deliveryAddress && (
        <Card>
          <CardContent className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" /> Delivering to: {order.deliveryAddress}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
