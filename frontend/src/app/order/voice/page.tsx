'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Mic, Square, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { CustomerShell } from '@/components/customer-shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { orderService } from '@/lib/services';
import { apiErrorMessage } from '@/lib/api';

export default function VoiceOrderPage() {
  return (
    <CustomerShell roles={['CUSTOMER', 'STAFF', 'ADMIN']}>
      <VoiceOrder />
    </CustomerShell>
  );
}

function VoiceOrder() {
  const router = useRouter();
  const [recording, setRecording] = useState(false);
  const [audio, setAudio] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/mpeg' });
        const file = new File([blob], `voice-order-${Date.now()}.mp3`, { type: 'audio/mpeg' });
        setAudio(file);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRef.current = recorder;
      setRecording(true);
    } catch {
      toast.error('Microphone access denied');
    }
  };

  const stopRecording = () => {
    mediaRef.current?.stop();
    setRecording(false);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAudio(file);
      setAudioUrl(URL.createObjectURL(file));
    }
  };

  const submit = async () => {
    if (!audio) return toast.error('Record or upload a voice note first');
    setSubmitting(true);
    try {
      const order = await orderService.createVoice(audio, notes || undefined);
      toast.success(`Voice order ${order.orderNumber} submitted!`);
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
            <Mic className="h-5 w-5 text-primary" /> Voice order
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Record your shopping list as a voice note. Our team will review it and confirm.
          </p>

          <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed p-6">
            {recording ? (
              <Button onClick={stopRecording} variant="destructive" size="lg">
                <Square className="h-5 w-5" /> Stop recording
              </Button>
            ) : (
              <Button onClick={startRecording} size="lg">
                <Mic className="h-5 w-5" /> Start recording
              </Button>
            )}

            <div className="text-xs text-muted-foreground">or</div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-primary hover:underline">
              <Upload className="h-4 w-4" /> Upload audio (mp3/wav/m4a)
              <input type="file" accept=".mp3,.wav,.m4a,audio/*" className="hidden" onChange={onFile} />
            </label>

            {audioUrl && <audio controls src={audioUrl} className="w-full" />}
          </div>

          <Textarea
            placeholder="Additional notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <Button className="w-full" onClick={submit} disabled={submitting || !audio}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Submit voice order
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
