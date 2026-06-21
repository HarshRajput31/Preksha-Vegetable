'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/app-shell';
import { VegetableCard } from '@/components/vegetable-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useCart } from '@/lib/cart-store';
import { vegetableService, orderService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { Vegetable, VegetableCategory } from '@/lib/types';

const CATEGORIES: ('ALL' | VegetableCategory)[] = ['ALL', 'LEAFY', 'ROOT', 'FRUIT', 'HERB', 'OTHER'];

export default function CatalogPage() {
  return (
    <AppShell roles={['CUSTOMER', 'STAFF', 'ADMIN']}>
      <Catalog />
    </AppShell>
  );
}

function Catalog() {
  const router = useRouter();
  const cart = useCart();
  const [items, setItems] = useState<Vegetable[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'ALL' | VegetableCategory>('ALL');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    vegetableService
      .list({ active: true, pageSize: 100 })
      .then((res) => active && setItems(res.items))
      .catch((e) => toast.error(apiErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () =>
      items.filter(
        (v) =>
          (category === 'ALL' || v.category === category) &&
          v.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [items, category, search],
  );

  const placeOrder = async () => {
    if (cart.lines.length === 0) return;
    setPlacing(true);
    try {
      const order = await orderService.createText({
        items: cart.lines.map((l) => ({ vegetableId: l.vegetableId, quantity: l.quantity })),
        notes: notes || undefined,
      });
      cart.clear();
      setNotes('');
      toast.success(`Order ${order.orderNumber} placed!`);
      router.push(`/orders/${order.id}`);
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search vegetables…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <Tabs value={category} onValueChange={(v) => setCategory(v as typeof category)}>
          <TabsList className="flex-wrap">
            {CATEGORIES.map((c) => (
              <TabsTrigger key={c} value={c}>
                {c[0] + c.slice(1).toLowerCase()}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {filtered.map((v) => (
              <VegetableCard key={v.id} vegetable={v} onAdd={(veg) => cart.add(veg)} />
            ))}
            {filtered.length === 0 && (
              <p className="col-span-full py-10 text-center text-muted-foreground">
                No vegetables found.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Cart */}
      <Card className="h-fit lg:sticky lg:top-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" /> Your cart ({cart.count()})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {cart.lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">Your cart is empty.</p>
          ) : (
            <>
              {cart.lines.map((l) => (
                <div key={l.vegetableId} className="flex items-center gap-2 text-sm">
                  <div className="flex-1">
                    <p className="font-medium">{l.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(l.price)}/{l.unit}
                    </p>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    step="0.5"
                    value={l.quantity}
                    onChange={(e) => cart.setQty(l.vegetableId, Number(e.target.value))}
                    className="h-8 w-16"
                  />
                  <Button variant="ghost" size="icon" onClick={() => cart.remove(l.vegetableId)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Textarea
                placeholder="Order notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="flex items-center justify-between border-t pt-3 font-semibold">
                <span>Subtotal</span>
                <span>{formatCurrency(cart.subtotal())}</span>
              </div>
              <Button className="w-full" onClick={placeOrder} disabled={placing}>
                {placing && <Loader2 className="h-4 w-4 animate-spin" />} Place order
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
