'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Boxes,
  LayoutDashboard,
  Leaf,
  LogOut,
  Receipt,
  Settings,
  ShoppingCart,
  Users,
} from 'lucide-react';
import { RouteGuard } from '@/components/route-guard';
import { NotificationBell } from '@/components/notification-bell';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/providers/auth-provider';
import { useSocket } from '@/providers/socket-provider';
import { cn } from '@/lib/utils';
import type { Role } from '@/lib/types';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/pos', label: 'POS', icon: Receipt },
];

/** Admin/staff layout: fixed left sidebar + top bar, matching the dashboard design. */
export function AdminShell({
  children,
  roles = ['ADMIN', 'STAFF'],
  title,
}: {
  children: React.ReactNode;
  roles?: Role[];
  title?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { connected } = useSocket();

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
    : 'U';

  return (
    <RouteGuard roles={roles}>
      <div className="flex min-h-screen bg-secondary/30">
        {/* Sidebar */}
        <aside className="hidden w-60 shrink-0 flex-col border-r bg-background md:flex">
          <div className="flex h-16 items-center gap-2 border-b px-5 font-bold text-primary">
            <Leaf className="h-6 w-6" />
            <span>FreshVeg</span>
          </div>
          <nav className="flex-1 space-y-1 p-3">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t p-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4" /> Settings
            </div>
          </div>
        </aside>

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur md:px-6">
            <div className="flex items-center gap-2">
              <Leaf className="h-5 w-5 text-primary md:hidden" />
              <h1 className="text-lg font-semibold">{title ?? 'Admin Dashboard'}</h1>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="hidden items-center gap-1.5 rounded-full border px-2 py-1 text-xs text-muted-foreground sm:flex"
                title={connected ? 'Realtime connected' : 'Realtime offline'}
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    connected ? 'bg-green-500' : 'bg-muted-foreground',
                  )}
                />
                {connected ? 'Live' : 'Offline'}
              </span>
              {user && <NotificationBell />}
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 rounded-full p-1 hover:bg-accent">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <span className="hidden text-sm font-medium sm:inline">{user?.name}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => void logout().then(() => router.push('/'))}>
                    <LogOut className="h-4 w-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          {/* Mobile nav (sidebar hidden) */}
          <nav className="flex gap-1 overflow-x-auto border-b bg-background px-2 py-2 md:hidden">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium',
                    active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground',
                  )}
                >
                  <item.icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </RouteGuard>
  );
}

export { Bell };
