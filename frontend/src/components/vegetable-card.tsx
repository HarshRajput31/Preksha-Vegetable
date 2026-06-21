'use client';

import { Leaf, Plus } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { optimized } from '@/lib/cloudinary';
import { formatCurrency } from '@/lib/utils';
import type { Vegetable } from '@/lib/types';

export function VegetableCard({
  vegetable,
  onAdd,
}: {
  vegetable: Vegetable;
  onAdd?: (v: Vegetable) => void;
}) {
  const lowStock = Number(vegetable.stockQty) <= Number(vegetable.lowStockThreshold);
  const out = Number(vegetable.stockQty) <= 0;

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/3] w-full bg-muted">
        {vegetable.imageUrl ? (
          // Responsive + lazy-loaded Cloudinary delivery.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={optimized(vegetable.imageUrl, { width: 480, crop: 'fill' })}
            alt={vegetable.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <Leaf className="h-10 w-10" />
          </div>
        )}
        {lowStock && !out && (
          <Badge variant="warning" className="absolute left-2 top-2">
            Low stock
          </Badge>
        )}
        {out && (
          <Badge variant="destructive" className="absolute left-2 top-2">
            Out of stock
          </Badge>
        )}
      </div>
      <CardContent className="space-y-2 p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-semibold">{vegetable.name}</p>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {vegetable.category}
            </p>
          </div>
          <span className="font-bold text-primary">
            {formatCurrency(vegetable.price)}/{vegetable.unit}
          </span>
        </div>
        {onAdd && (
          <Button onClick={() => onAdd(vegetable)} disabled={out} className="w-full" size="sm">
            <Plus className="h-4 w-4" /> Add to cart
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
