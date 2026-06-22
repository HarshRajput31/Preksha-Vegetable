'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from '@/components/admin-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAdminOrderEvents } from '@/hooks/use-order-events';
import { useNotifications } from '@/hooks/use-notifications';
import { adminService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';
import { cn, formatDateTime } from '@/lib/utils';
import type { Role, User } from '@/lib/types';

const ROLES: Role[] = ['CUSTOMER', 'STAFF', 'ADMIN'];

export default function CustomersPage() {
  return (
    <AdminShell title="Customer & Notification" roles={['ADMIN']}>
      <Customers />
    </AdminShell>
  );
}

function Customers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    adminService
      .listUsers({ pageSize: 100 })
      .then((res) => setUsers(res.items))
      .catch((e) => toast.error(apiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // New registrations appear live.
  useAdminOrderEvents({
    onNewCustomer: useCallback(() => load(), [load]),
  });

  const changeRole = async (id: string, role: Role) => {
    try {
      const updated = await adminService.setRole(id, role);
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
      toast.success('Role updated');
    } catch (e) {
      toast.error(apiErrorMessage(e));
    }
  };

  const toggleActive = async (u: User) => {
    try {
      const updated = await adminService.setActive(u.id, !u.isActive);
      setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
    } catch (e) {
      toast.error(apiErrorMessage(e));
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Customers</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-left">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Joined</th>
                  <th className="p-3">Role</th>
                  <th className="p-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b last:border-0">
                    <td className="p-3 font-medium">{u.name}</td>
                    <td className="p-3 text-muted-foreground">{u.email}</td>
                    <td className="p-3 text-muted-foreground">{formatDateTime(u.createdAt)}</td>
                    <td className="p-3">
                      <select
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        value={u.role}
                        onChange={(e) => changeRole(u.id, e.target.value as Role)}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-end gap-2">
                        <Badge variant={u.isActive ? 'success' : 'secondary'}>
                          {u.isActive ? 'Active' : 'Disabled'}
                        </Badge>
                        <Button variant="outline" size="sm" onClick={() => toggleActive(u)}>
                          {u.isActive ? 'Disable' : 'Enable'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <NotificationPanel />
    </div>
  );
}

/** Live notification center beside the customer table (matches the design). */
function NotificationPanel() {
  const { items, unread, markAllRead, markRead } = useNotifications();
  return (
    <Card className="h-fit">
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Bell className="h-4 w-4" /> Notification Center
          {unread > 0 && <Badge variant="destructive">{unread}</Badge>}
        </CardTitle>
        {unread > 0 && (
          <Button variant="ghost" size="sm" onClick={() => void markAllRead()}>
            <CheckCheck className="h-4 w-4" />
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No notifications yet</p>
        ) : (
          items.slice(0, 12).map((n) => (
            <button
              key={n.id}
              onClick={() => void markRead(n.id)}
              className={cn(
                'flex w-full flex-col items-start gap-0.5 rounded-md border p-2.5 text-left transition-colors hover:bg-accent',
                !n.isRead && 'border-primary/40 bg-primary/5',
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-sm font-medium">{n.title}</span>
                {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary" />}
              </div>
              {n.body && <span className="text-xs text-muted-foreground">{n.body}</span>}
              <span className="text-[10px] text-muted-foreground">{formatDateTime(n.createdAt)}</span>
            </button>
          ))
        )}
      </CardContent>
    </Card>
  );
}
