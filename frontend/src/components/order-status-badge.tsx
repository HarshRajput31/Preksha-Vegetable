import { Badge } from '@/components/ui/badge';
import { statusLabel } from '@/lib/utils';
import type { OrderStatus } from '@/lib/types';

const VARIANT: Record<OrderStatus, React.ComponentProps<typeof Badge>['variant']> = {
  SUBMITTED: 'secondary',
  VIEWED: 'secondary',
  APPROVED: 'default',
  PREPARING: 'warning',
  OUT_FOR_DELIVERY: 'warning',
  DELIVERED: 'success',
  CANCELLED: 'destructive',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={VARIANT[status]}>{statusLabel(status)}</Badge>;
}
