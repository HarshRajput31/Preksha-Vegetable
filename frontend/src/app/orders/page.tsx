'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Camera, ChevronRight, FileText, Loader2, Mic } from 'lucide-react';
import { CustomerShell } from '@/components/customer-shell';
import { Card, CardContent } from '@/components/ui/card';
import { OrderStatusBadge } from '@/components/order-status-badge';
import { useCustomerOrderEvents } from '@/hooks/use-order-events';
import { orderService } from '@/lib/services';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import type { Order, OrderType } from '@/lib/types';

const TYPE_ICON: Record<OrderType, React.ElementType> = {
  TEXT: FileText,
  VOICE: Mic,
  PHOTO: Camera,
};

export default function OrdersPage() {
  return (
    <CustomerShell>
      <OrdersList />
    </CustomerShell>
  );
}

function OrdersList() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    orderService
      .list({ pageSize: 50 })
      .then((res) => setOrders(res.items))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useCustomerOrderEvents(useCallback(() => load(), [load]));

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">My Orders</h1>
      {orders.length === 0 ? (
        <p className="text-muted-foreground">No orders yet.</p>
      ) : (
        <div className="space-y-2">
          {orders.map((o) => {
            const Icon = TYPE_ICON[o.type];
            return (
              <Link key={o.id} href={`/orders/${o.id}`}>
                <Card className="transition-colors hover:bg-accent">
                  <CardContent className="flex items-center gap-3 p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{o.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {o.items.length || o.attachments.length} item(s) · {formatDateTime(o.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <OrderStatusBadge status={o.status} />
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
