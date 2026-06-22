'use client';

import Link from 'next/link';
import { ArrowRight, Search, Leaf } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';

const PRICE_FEED = [
  { name: 'Tomato', price: 45, unit: 'kg', emoji: '🍅' },
  { name: 'Potato', price: 28, unit: 'kg', emoji: '🥔' },
  { name: 'Onion', price: 32, unit: 'kg', emoji: '🧅' },
  { name: 'Carrot', price: 40, unit: 'kg', emoji: '🥕' },
];

const STEPS = [
  { n: 1, title: 'Browse', desc: 'Pick from daily fresh stock' },
  { n: 2, title: 'Order', desc: 'Text, voice, or photo' },
  { n: 3, title: 'Track', desc: 'Live until delivery' },
];

export default function LandingPage() {
  return (
    <div className="mx-auto min-h-screen max-w-md bg-background pb-10 md:max-w-lg">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-b-3xl bg-gradient-to-br from-green-700 via-green-600 to-green-500 px-6 pb-10 pt-12 text-white">
        <div className="absolute -right-6 -top-4 text-[120px] leading-none opacity-20 select-none">
          🥬
        </div>
        <div className="relative space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur">
            <Leaf className="h-3.5 w-3.5" /> Farm to Table
          </span>
          <h1 className="text-4xl font-extrabold leading-tight">
            Fresh Greens,
            <br />
            Farm to Table.
          </h1>
          <p className="max-w-xs text-sm text-white/85">
            Order farm-fresh vegetables and track every step — from harvest to your door.
          </p>
          <Link href="/catalog">
            <Button size="lg" className="bg-white text-green-700 hover:bg-white/90">
              Start Shopping <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>

          {/* Search bar */}
          <Link
            href="/catalog"
            className="flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm text-muted-foreground shadow-lg"
          >
            <Search className="h-4 w-4" />
            Search for tomatoes, spinach…
          </Link>
        </div>
      </section>

      {/* Daily price feed */}
      <section className="px-6 pt-6">
        <h2 className="mb-3 text-sm font-semibold">Daily price feed</h2>
        <div className="grid grid-cols-2 gap-3">
          {PRICE_FEED.map((p) => (
            <Card key={p.name}>
              <CardContent className="flex items-center gap-3 p-3">
                <span className="text-2xl">{p.emoji}</span>
                <div>
                  <p className="text-sm font-medium">{p.name}</p>
                  <p className="text-xs text-primary">
                    {formatCurrency(p.price)}/{p.unit}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 pt-8">
        <h2 className="mb-3 text-sm font-semibold">How it works</h2>
        <div className="grid grid-cols-3 gap-3">
          {STEPS.map((s) => (
            <Card key={s.n} className="text-center">
              <CardContent className="space-y-1 p-4">
                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {s.n}
                </div>
                <p className="text-sm font-semibold">{s.title}</p>
                <p className="text-[11px] text-muted-foreground">{s.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="px-6 pt-8">
        <Card className="bg-primary/5">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="font-semibold">New here?</p>
              <p className="text-xs text-muted-foreground">Create an account to start ordering.</p>
            </div>
            <div className="flex gap-2">
              <Link href="/login">
                <Button variant="outline" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Sign up</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
