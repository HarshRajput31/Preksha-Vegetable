'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Minus, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from '@/components/admin-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { vegetableService, posService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { PaymentMethod, Vegetable } from '@/lib/types';

interface Line {
  vegetableId: string;
  name: string;
  unit: string;
  price: number;
  quantity: number;
}

const TAX_RATE = 0.05;

export default function POSPage() {
  return (
    <AdminShell title="POS Terminal">
      <POS />
    </AdminShell>
  );
}

function POS() {
  const [products, setProducts] = useState<Vegetable[]>([]);
  const [search, setSearch] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [payment, setPayment] = useState<PaymentMethod>('CASH');
  const [submitting, setSubmitting] = useState(false);
  const [today, setToday] = useState<{ count: number; total: number }>({ count: 0, total: 0 });

  const loadToday = useCallback(() => {
    posService.todaySummary().then(setToday).catch(() => undefined);
  }, []);

  useEffect(() => {
    vegetableService
      .list({ active: true, pageSize: 100 })
      .then((res) => setProducts(res.items))
      .catch((e) => toast.error(apiErrorMessage(e)));
    loadToday();
  }, [loadToday]);

  const filtered = useMemo(
    () => products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())),
    [products, search],
  );

  const addLine = (v: Vegetable) =>
    setLines((prev) => {
      const existing = prev.find((l) => l.vegetableId === v.id);
      if (existing) {
        return prev.map((l) => (l.vegetableId === v.id ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [
        ...prev,
        { vegetableId: v.id, name: v.name, unit: v.unit, price: Number(v.price), quantity: 1 },
      ];
    });

  const setQty = (id: string, delta: number) =>
    setLines((prev) =>
      prev
        .map((l) => (l.vegetableId === id ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0),
    );

  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  const checkout = async () => {
    if (lines.length === 0) return;
    setSubmitting(true);
    try {
      const sale = await posService.createSale({
        paymentMethod: payment,
        taxRate: TAX_RATE,
        items: lines.map((l) => ({ vegetableId: l.vegetableId, quantity: l.quantity })),
      });
      toast.success(`Sale ${sale.saleNumber} completed — ${formatCurrency(total)}`);
      setLines([]);
      loadToday();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">Select products</h2>
          <div className="text-right text-sm">
            <p className="text-muted-foreground">Today</p>
            <p className="font-semibold">
              {today.count} sales · {formatCurrency(today.total)}
            </p>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search products…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {filtered.map((v) => (
            <button
              key={v.id}
              onClick={() => addLine(v)}
              className="rounded-xl border p-4 text-left transition-colors hover:border-primary hover:bg-accent"
            >
              <p className="font-medium">{v.name}</p>
              <p className="text-sm text-primary">
                {formatCurrency(v.price)}/{v.unit}
              </p>
              <p className="text-xs text-muted-foreground">{v.stockQty} in stock</p>
            </button>
          ))}
        </div>
      </div>

      {/* Ticket */}
      <Card className="h-fit lg:sticky lg:top-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5" /> Current sale
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">Tap a product to add it.</p>
          ) : (
            <>
              {lines.map((l) => (
                <div key={l.vegetableId} className="flex items-center gap-2 text-sm">
                  <div className="flex-1">
                    <p className="font-medium">{l.name}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(l.price)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setQty(l.vegetableId, -1)}>
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-6 text-center">{l.quantity}</span>
                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setQty(l.vegetableId, 1)}>
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setLines((p) => p.filter((x) => x.vegetableId !== l.vegetableId))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              <div className="space-y-1 border-t pt-3 text-sm">
                <Row label="Subtotal" value={formatCurrency(subtotal)} />
                <Row label={`Tax (${TAX_RATE * 100}%)`} value={formatCurrency(tax)} />
                <div className="flex justify-between border-t pt-1 text-base font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </div>

              <div className="flex gap-2">
                {(['CASH', 'CARD', 'UPI'] as PaymentMethod[]).map((m) => (
                  <Button
                    key={m}
                    type="button"
                    variant={payment === m ? 'default' : 'outline'}
                    size="sm"
                    className="flex-1"
                    onClick={() => setPayment(m)}
                  >
                    {m}
                  </Button>
                ))}
              </div>

              <Button className="w-full" onClick={checkout} disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Complete sale
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-muted-foreground">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
