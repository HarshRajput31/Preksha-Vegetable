'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, Loader2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { CustomerShell } from '@/components/customer-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { orderService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';

export default function PhotoOrderPage() {
  return (
    <CustomerShell roles={['CUSTOMER', 'STAFF', 'ADMIN']}>
      <PhotoOrder />
    </CustomerShell>
  );
}

interface Preview {
  file: File;
  url: string;
}

function PhotoOrder() {
  const router = useRouter();
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 5 - previews.length);
    setPreviews((prev) => [
      ...prev,
      ...files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    ]);
  };

  const remove = (i: number) => setPreviews((prev) => prev.filter((_, idx) => idx !== i));

  const submit = async () => {
    if (previews.length === 0) return toast.error('Add at least one photo');
    setSubmitting(true);
    try {
      const order = await orderService.createPhoto(
        previews.map((p) => p.file),
        notes || undefined,
      );
      toast.success(`Photo order ${order.orderNumber} submitted!`);
      router.push(`/orders/${order.id}`);
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" /> Photo order
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Snap a photo of your handwritten list or the produce you want (up to 5 images).
          </p>

          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground hover:bg-accent">
            <Upload className="h-8 w-8 text-primary" />
            Tap to add photos (jpg/png/webp)
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/*"
              multiple
              className="hidden"
              onChange={onFiles}
            />
          </label>

          {previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {previews.map((p, i) => (
                <div key={i} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="" className="aspect-square w-full rounded-lg object-cover" />
                  <button
                    onClick={() => remove(i)}
                    className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <Textarea
            placeholder="Additional notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <Button className="w-full" onClick={submit} disabled={submitting || previews.length === 0}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Submit photo order
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
