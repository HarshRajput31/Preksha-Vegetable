'use client';

import { Toaster } from 'sonner';
import { QueryProvider } from './query-provider';
import { AuthProvider } from './auth-provider';
import { SocketProvider } from './socket-provider';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <AuthProvider>
        <SocketProvider>
          {children}
          <Toaster richColors position="top-right" />
        </SocketProvider>
      </AuthProvider>
    </QueryProvider>
  );
}
