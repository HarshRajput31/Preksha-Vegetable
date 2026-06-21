'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/app-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAdminOrderEvents } from '@/hooks/use-order-events';
import { adminService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import type { Role, User } from '@/lib/types';

const ROLES: Role[] = ['CUSTOMER', 'STAFF', 'ADMIN'];

export default function CustomersPage() {
  return (
    <AppShell roles={['ADMIN']}>
      <Customers />
    </AppShell>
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
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Customers & Users</h1>
      <Card>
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
    </div>
  );
}
