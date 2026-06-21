'use client';

import { AppHeader } from '@/components/app-header';
import { RouteGuard } from '@/components/route-guard';
import type { Role } from '@/lib/types';

/** Authenticated page shell: header + role guard. */
export function AppShell({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: Role[];
}) {
  return (
    <RouteGuard roles={roles}>
      <AppHeader />
      <main className="container py-6">{children}</main>
    </RouteGuard>
  );
}
