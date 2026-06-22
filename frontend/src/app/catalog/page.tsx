'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Apple, Carrot, Leaf, Loader2, Search, ShoppingCart, Sprout } from 'lucide-react';
import { toast } from 'sonner';
import { CustomerShell } from '@/components/customer-shell';
import { VegetableCard } from '@/components/vegetable-card';
import { Input } from '@/components/ui/input';
import { useCart } from '@/lib/cart-store';
import { vegetableService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';
import { cn, formatCurrency } from '@/lib/utils';
import type { Vegetable, VegetableCategory } from '@/lib/types';

const CATEGORIES: { key: 'ALL' | VegetableCategory; label: string; icon: React.ElementType }[] = [
  { key: 'ALL', label: 'All', icon: Sprout },
  { key: 'LEAFY', label: 'Leafy', icon: Leaf },
  { key: 'ROOT', label: 'Root', icon: Carrot },
  { key: 'FRUIT', label: 'Fruits', icon: Apple },
  { key: 'HERB', label: 'Herbs', icon: Sprout },
];

export default function CatalogPage() {
  return (
    <CustomerShell>
      <Catalog />
    </CustomerShell>
  );
}

function Catalog() {
  const router = useRouter();
  const cart = useCart();
  const [items, setItems] = useState<Vegetable[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'ALL' | VegetableCategory>('ALL');

  useEffect(() => {
    setLoading(true);
    vegetableService
      .list({ active: true, pageSize: 100 })
      .then((res) => setItems(res.items))
      .catch((e) => toast.error(apiErrorMessage(e)))
      .finally(() => setLoading(false));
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Vegetable Catalog</h1>
        <Link href="/checkout" className="relative">
          <ShoppingCart className="h-6 w-6" />
          {cart.count() > 0 && (
            <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {cart.count()}
            </span>
          )}
        </Link>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search"
          className="rounded-full pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            onClick={() => setCategory(c.key)}
            className={cn(
              'flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
              category === c.key
                ? 'border-primary bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground',
            )}
          >
            <c.icon className="h-4 w-4" />
            {c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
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

      {/* Sticky cart bar */}
      {cart.count() > 0 && (
        <button
          onClick={() => router.push('/checkout')}
          className="fixed inset-x-0 bottom-24 mx-auto flex max-w-md items-center justify-between gap-3 rounded-full bg-primary px-5 py-3 text-primary-foreground shadow-lg md:max-w-2xl"
          style={{ width: 'calc(100% - 2rem)' }}
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <ShoppingCart className="h-4 w-4" /> {cart.count()} item(s)
          </span>
          <span className="text-sm font-bold">{formatCurrency(cart.subtotal())} · Checkout</span>
        </button>
      )}
    </div>
  );
}
