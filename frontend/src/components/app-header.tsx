'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Leaf, LogOut, ShoppingBasket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NotificationBell } from '@/components/notification-bell';
import { useAuth } from '@/providers/auth-provider';
import { useSocket } from '@/providers/socket-provider';
import { cn } from '@/lib/utils';

export function AppHeader() {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const router = useRouter();

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
    : 'U';

  const navByRole = () => {
    if (user?.role === 'ADMIN' || user?.role === 'STAFF') {
      return [
        { href: '/admin', label: 'Dashboard' },
        { href: '/admin/inventory', label: 'Inventory' },
        { href: '/admin/orders', label: 'Orders' },
        { href: '/pos', label: 'POS' },
      ];
    }
    return [
      { href: '/dashboard', label: 'Home' },
      { href: '/catalog', label: 'Catalog' },
      { href: '/orders', label: 'My Orders' },
    ];
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-primary">
          <Leaf className="h-6 w-6" />
          <span>FreshVeg Connect</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navByRole().map((item) => (
            <Link key={item.href} href={item.href}>
              <Button variant="ghost" size="sm">
                {item.label}
              </Button>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              'hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex',
              'rounded-full border px-2 py-1',
            )}
            title={connected ? 'Realtime connected' : 'Realtime offline'}
          >
            <span
              className={cn('h-2 w-2 rounded-full', connected ? 'bg-green-500' : 'bg-muted-foreground')}
            />
            {connected ? 'Live' : 'Offline'}
          </span>

          {user && <NotificationBell />}

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="gap-2 px-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <span className="hidden text-sm font-medium sm:inline">{user.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push('/profile')}>
                  <ShoppingBasket className="h-4 w-4" /> Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void logout().then(() => router.push('/'))}>
                  <LogOut className="h-4 w-4" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link href="/login">
              <Button size="sm">Sign in</Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
