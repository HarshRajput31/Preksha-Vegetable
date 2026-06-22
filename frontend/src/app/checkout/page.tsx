'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Loader2, MapPin, Minus, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { CustomerShell } from '@/components/customer-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useCart } from '@/lib/cart-store';
import { useAuth } from '@/providers/auth-provider';
import { orderService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

export default function CheckoutPage() {
  return (
    <CustomerShell>
      <Checkout />
    </CustomerShell>
  );
}

function Checkout() {
  const router = useRouter();
  const cart = useCart();
  const { user } = useAuth();
  const [notes, setNotes] = useState('');
  const [address, setAddress] = useState(user?.address ?? '');
  const [placing, setPlacing] = useState(false);

  const placeOrder = async () => {
    if (cart.lines.length === 0) return;
    setPlacing(true);
    try {
      const order = await orderService.createText({
        items: cart.lines.map((l) => ({ vegetableId: l.vegetableId, quantity: l.quantity })),
        notes: notes || undefined,
        deliveryAddress: address || undefined,
      });
      cart.clear();
      toast.success(`Order ${order.orderNumber} placed!`);
      router.push(`/orders/${order.id}`);
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link href="/catalog" className="rounded-full p-1 hover:bg-accent">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold">Place Order</h1>
      </div>

      {cart.lines.length === 0 ? (
        <Card>
          <CardContent className="space-y-3 p-6 text-center">
            <p className="text-muted-foreground">Your cart is empty.</p>
            <Link href="/catalog">
              <Button>Browse catalog</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Order summary */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Order Summary</h2>
            <Card>
              <CardContent className="divide-y p-0">
                {cart.lines.map((l) => (
                  <div key={l.vegetableId} className="flex items-center gap-3 p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-lg">
                      🥬
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{l.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatCurrency(l.price)}/{l.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => cart.setQty(l.vegetableId, l.quantity - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-6 text-center text-sm">{l.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => cart.setQty(l.vegetableId, l.quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => cart.remove(l.vegetableId)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>

          {/* Delivery address */}
          <section className="space-y-2">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
              <MapPin className="h-4 w-4" /> Delivery Address
            </h2>
            <Input
              placeholder="Enter delivery address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </section>

          {/* Notes */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Order Notes</h2>
            <Textarea
              placeholder="Any special instructions? (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </section>

          {/* Total + confirm */}
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Items ({cart.count()})</span>
                <span>{formatCurrency(cart.subtotal())}</span>
              </div>
              <div className="flex items-center justify-between border-t pt-3 text-lg font-bold">
                <span>Total</span>
                <span>{formatCurrency(cart.subtotal())}</span>
              </div>
              <Button className="w-full" size="lg" onClick={placeOrder} disabled={placing}>
                {placing && <Loader2 className="h-4 w-4 animate-spin" />} Confirm Order
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
