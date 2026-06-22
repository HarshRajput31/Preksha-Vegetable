'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, ClipboardList, User, Leaf } from 'lucide-react';
import { RouteGuard } from '@/components/route-guard';
import { cn } from '@/lib/utils';
import type { Role } from '@/lib/types';

const NAV = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/catalog', label: 'Catalog', icon: Search },
  { href: '/orders', label: 'Orders', icon: ClipboardList },
  { href: '/profile', label: 'Profile', icon: User },
];

/**
 * Mobile-first customer layout with a fixed bottom navigation bar and a
 * floating center "quick order" action, matching the app mockups.
 */
export function CustomerShell({
  children,
  roles = ['CUSTOMER', 'STAFF', 'ADMIN'],
}: {
  children: React.ReactNode;
  roles?: Role[];
}) {
  const pathname = usePathname();

  return (
    <RouteGuard roles={roles}>
      <div className="mx-auto flex min-h-screen max-w-md flex-col bg-background pb-20 shadow-sm md:max-w-2xl">
        <main className="flex-1 px-4 pt-4">{children}</main>

        {/* Bottom navigation */}
        <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md md:max-w-2xl">
          <div className="relative mx-3 mb-3 flex items-center justify-between rounded-2xl border bg-background/95 px-6 py-2 shadow-lg backdrop-blur">
            {NAV.slice(0, 2).map((item) => (
              <NavItem key={item.href} item={item} active={pathname === item.href} />
            ))}

            {/* Center floating quick-order button */}
            <Link
              href="/catalog"
              className="absolute left-1/2 top-0 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background"
              aria-label="Quick order"
            >
              <Leaf className="h-5 w-5" />
            </Link>
            <span className="w-12" />

            {NAV.slice(2).map((item) => (
              <NavItem key={item.href} item={item} active={pathname === item.href} />
            ))}
          </div>
        </nav>
      </div>
    </RouteGuard>
  );
}

function NavItem({
  item,
  active,
}: {
  item: { href: string; label: string; icon: React.ElementType };
  active: boolean;
}) {
  return (
    <Link
      href={item.href}
      className={cn(
        'flex flex-col items-center gap-0.5 text-[10px] font-medium transition-colors',
        active ? 'text-primary' : 'text-muted-foreground',
      )}
    >
      <item.icon className="h-5 w-5" />
      {item.label}
    </Link>
  );
}
