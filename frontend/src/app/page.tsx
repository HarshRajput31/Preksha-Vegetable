'use client';

import Link from 'next/link';
import { ArrowRight, Leaf, Mic, Camera, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AppHeader } from '@/components/app-header';

const STEPS = [
  { icon: Leaf, title: 'Browse fresh produce', desc: 'Daily price feed from local farms.' },
  { icon: Mic, title: 'Order your way', desc: 'Text, voice note, or a photo of your list.' },
  { icon: Truck, title: 'Track in real time', desc: 'Live updates from approval to delivery.' },
];

export default function LandingPage() {
  return (
    <>
      <AppHeader />
      <main>
        {/* Hero */}
        <section className="bg-gradient-to-b from-primary/10 to-background">
          <div className="container grid items-center gap-8 py-16 md:grid-cols-2">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                <Leaf className="h-4 w-4" /> Farm to Table
              </span>
              <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
                Fresh Greens, <span className="text-primary">Delivered Fast.</span>
              </h1>
              <p className="max-w-md text-muted-foreground">
                Order farm-fresh vegetables by text, voice, or photo. Track every order in real
                time, from the moment we see it to the moment it reaches your door.
              </p>
              <div className="flex gap-3">
                <Link href="/catalog">
                  <Button size="lg">
                    Start Shopping <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="lg" variant="outline">
                    Create account
                  </Button>
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {['Tomato 45/kg', 'Onion 32/kg', 'Spinach 20/bunch', 'Carrot 40/kg'].map((p) => (
                <Card key={p} className="bg-background/70">
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Leaf className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-medium">{p}</span>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="container py-16">
          <h2 className="mb-8 text-center text-2xl font-bold">How it works</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Card key={s.title}>
                <CardContent className="space-y-3 p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <s.icon className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-muted-foreground">Step {i + 1}</p>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="text-sm text-muted-foreground">{s.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Ordering modes */}
        <section className="border-t bg-secondary/40">
          <div className="container grid gap-6 py-16 md:grid-cols-3">
            {[
              { icon: Leaf, label: 'Text order', href: '/catalog' },
              { icon: Mic, label: 'Voice note order', href: '/order/voice' },
              { icon: Camera, label: 'Photo order', href: '/order/photo' },
            ].map((m) => (
              <Link key={m.label} href={m.href}>
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
                    <m.icon className="h-8 w-8 text-primary" />
                    <span className="font-medium">{m.label}</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
