import { Check } from 'lucide-react';
import { cn, formatDateTime, statusLabel } from '@/lib/utils';
import type { OrderStatus, OrderTracking } from '@/lib/types';

const FLOW: OrderStatus[] = [
  'SUBMITTED',
  'VIEWED',
  'APPROVED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

/** Amazon-style vertical order tracking timeline. */
export function OrderTimeline({
  tracking,
  current,
}: {
  tracking: OrderTracking[];
  current: OrderStatus;
}) {
  const reachedIndex = FLOW.indexOf(current);
  const byStatus = new Map(tracking.map((t) => [t.status, t]));

  if (current === 'CANCELLED') {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
        This order was cancelled.
      </div>
    );
  }

  return (
    <ol className="relative space-y-6">
      {FLOW.map((status, i) => {
        const done = i <= reachedIndex;
        const active = i === reachedIndex;
        const event = byStatus.get(status);
        return (
          <li key={status} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs',
                  done
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-muted-foreground/30 text-muted-foreground',
                )}
              >
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              {i < FLOW.length - 1 && (
                <span
                  className={cn('mt-1 h-8 w-0.5', done ? 'bg-primary' : 'bg-muted-foreground/20')}
                />
              )}
            </div>
            <div className="pb-2">
              <p className={cn('font-medium', active && 'text-primary')}>{statusLabel(status)}</p>
              {event && (
                <p className="text-xs text-muted-foreground">{formatDateTime(event.createdAt)}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
