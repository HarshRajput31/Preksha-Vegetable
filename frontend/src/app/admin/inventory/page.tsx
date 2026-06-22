'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminShell } from '@/components/admin-shell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { vegetableService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';
import { optimized } from '@/lib/cloudinary';
import { formatCurrency } from '@/lib/utils';
import type { Vegetable, VegetableCategory } from '@/lib/types';

const CATEGORIES: VegetableCategory[] = ['LEAFY', 'ROOT', 'FRUIT', 'HERB', 'OTHER'];

export default function InventoryPage() {
  return (
    <AdminShell title="Vegetable Management">
      <Inventory />
    </AdminShell>
  );
}

function Inventory() {
  const [items, setItems] = useState<Vegetable[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Vegetable | null>(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    vegetableService
      .list({ pageSize: 100 })
      .then((res) => setItems(res.items))
      .catch((e) => toast.error(apiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onSaved = () => {
    setOpen(false);
    setEditing(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this vegetable?')) return;
    try {
      await vegetableService.remove(id);
      toast.success('Deleted');
      load();
    } catch (e) {
      toast.error(apiErrorMessage(e));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">All Vegetables</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditing(null)}>
              <Plus className="h-4 w-4" /> Add New Vegetable
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit vegetable' : 'Add vegetable'}</DialogTitle>
            </DialogHeader>
            <VegetableForm vegetable={editing} onSaved={onSaved} />
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40 text-left">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((v) => {
                    const low = Number(v.stockQty) <= Number(v.lowStockThreshold);
                    return (
                      <tr key={v.id} className="border-b last:border-0">
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            {v.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={optimized(v.imageUrl, { width: 64, crop: 'fill' })}
                                alt={v.name}
                                className="h-9 w-9 rounded object-cover"
                              />
                            ) : (
                              <div className="h-9 w-9 rounded bg-muted" />
                            )}
                            <span className="font-medium">{v.name}</span>
                          </div>
                        </td>
                        <td className="p-3">{v.category}</td>
                        <td className="p-3">
                          {formatCurrency(v.price)}/{v.unit}
                        </td>
                        <td className="p-3">
                          {v.stockQty} {v.unit}
                        </td>
                        <td className="p-3">
                          {!v.isActive ? (
                            <Badge variant="secondary">Inactive</Badge>
                          ) : low ? (
                            <Badge variant="warning">Low</Badge>
                          ) : (
                            <Badge variant="success">Active</Badge>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center justify-end gap-1">
                            <ImageUploadButton vegetable={v} onDone={load} />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditing(v);
                                setOpen(true);
                              }}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => remove(v.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ImageUploadButton({ vegetable, onDone }: { vegetable: Vegetable; onDone: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      await vegetableService.uploadImage(vegetable.id, file);
      toast.success('Image updated');
      onDone();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button variant="ghost" size="icon" disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
      </Button>
      <input
        ref={ref}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/*"
        className="hidden"
        onChange={upload}
      />
    </>
  );
}

function VegetableForm({
  vegetable,
  onSaved,
}: {
  vegetable: Vegetable | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: vegetable?.name ?? '',
    category: vegetable?.category ?? 'OTHER',
    price: vegetable?.price ?? '',
    unit: vegetable?.unit ?? 'kg',
    stockQty: vegetable?.stockQty ?? '0',
    lowStockThreshold: vegetable?.lowStockThreshold ?? '5',
  });
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        category: form.category as VegetableCategory,
        price: Number(form.price),
        unit: form.unit,
        stockQty: Number(form.stockQty),
        lowStockThreshold: Number(form.lowStockThreshold),
      } as unknown as Partial<Vegetable>;
      if (vegetable) await vegetableService.update(vegetable.id, payload);
      else await vegetableService.create(payload);
      toast.success(vegetable ? 'Updated' : 'Created');
      onSaved();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-1.5">
        <Label>Name</Label>
        <Input value={form.name} onChange={set('name')} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>Category</Label>
          <select
            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as VegetableCategory }))}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Unit</Label>
          <Input value={form.unit} onChange={set('unit')} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label>Price</Label>
          <Input type="number" step="0.01" value={form.price} onChange={set('price')} required />
        </div>
        <div className="space-y-1.5">
          <Label>Stock</Label>
          <Input type="number" step="0.5" value={form.stockQty} onChange={set('stockQty')} />
        </div>
        <div className="space-y-1.5">
          <Label>Low at</Label>
          <Input
            type="number"
            step="0.5"
            value={form.lowStockThreshold}
            onChange={set('lowStockThreshold')}
          />
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={saving}>
        {saving && <Loader2 className="h-4 w-4 animate-spin" />} {vegetable ? 'Save changes' : 'Create'}
      </Button>
    </form>
  );
}
