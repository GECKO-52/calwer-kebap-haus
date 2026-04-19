import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import {
  type QrCode,
  useAdminQrList,
  useCreateQr,
  useRotateQr,
  useToggleQrActive,
} from '@/hooks/admin/useAdminQr';
import { motion } from 'framer-motion';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Plus,
  Copy,
  RotateCw,
  Eye,
  EyeOff,
  ExternalLink,
  QrCode as QrIcon,
  Download,
} from 'lucide-react';
import { adminFetch } from '@/hooks/admin/useAdminToken';
import { toast } from 'sonner';

const TYPE_META: Record<QrCode['type'], { label: string; color: string }> = {
  table: { label: 'Tisch', color: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  flyer: { label: 'Flyer', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  poster: { label: 'Plakat', color: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  karton: { label: 'Pizzakarton', color: 'bg-orange-500/15 text-orange-300 border-orange-500/30' },
  social: { label: 'Social', color: 'bg-pink-500/15 text-pink-300 border-pink-500/30' },
  custom: { label: 'Custom', color: 'bg-white/10 text-white/70 border-white/20' },
};

function CreateDialog({ token }: { token: string | null }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<QrCode['type']>('flyer');
  const [label, setLabel] = useState('');
  const [targetPath, setTargetPath] = useState('/');
  const mut = useCreateQr(token);

  async function submit() {
    try {
      const created = await mut.mutateAsync({ type, label: label || undefined, targetPath });
      toast.success(`Neuer QR-Code: ${created.slug}`);
      setOpen(false);
      setLabel('');
      setTargetPath('/');
    } catch (e) {
      toast.error(`Fehler: ${(e as Error).message}`);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-emerald-500 hover:bg-emerald-600 gap-2">
          <Plus className="w-4 h-4" />
          Neuer QR-Code
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-neutral-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>QR-Code erstellen</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Kanal / Typ</label>
            <Select value={type} onValueChange={v => setType(v as QrCode['type'])}>
              <SelectTrigger className="bg-black/40 border-white/10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-neutral-950 border-white/10">
                {Object.entries(TYPE_META).map(([k, m]) => (
                  <SelectItem key={k} value={k}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Bezeichnung (optional)</label>
            <input
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="z.B. Flyer Nagold Herbst 2026"
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-md text-sm focus:outline-none focus:border-emerald-500/50"
            />
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Ziel-Pfad</label>
            <input
              value={targetPath}
              onChange={e => setTargetPath(e.target.value)}
              placeholder="/?src=..."
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-md text-sm font-mono focus:outline-none focus:border-emerald-500/50"
            />
            <p className="text-[10px] text-white/40 mt-1.5">
              Nach Scan wird hierhin weitergeleitet. Tracking-Parameter bleiben als Kampagnen-Info erhalten.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Abbrechen
          </Button>
          <Button
            className="bg-emerald-500 hover:bg-emerald-600"
            disabled={mut.isPending}
            onClick={submit}
          >
            {mut.isPending ? 'Erstellt…' : 'Erstellen'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function QrRow({ qr, token }: { qr: QrCode; token: string | null }) {
  const rotate = useRotateQr(token);
  const toggle = useToggleQrActive(token);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const fullUrl = `${origin}/q/${qr.slug}`;

  async function copyUrl() {
    await navigator.clipboard.writeText(fullUrl);
    toast.success('URL kopiert');
  }

  async function downloadImage(ext: 'svg' | 'png', size = 1024) {
    const res = await adminFetch(
      token,
      `/api/admin/qr/${qr.slug}/image.${ext}?size=${size}`
    );
    if (!res.ok) {
      toast.error(`Download fehlgeschlagen (${res.status})`);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qr-${qr.slug}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success(`QR ${qr.slug}.${ext} gespeichert`);
  }

  const meta = TYPE_META[qr.type];

  return (
    <motion.tr
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`border-b border-white/5 hover:bg-white/[0.02] transition ${!qr.active && 'opacity-40'}`}
    >
      <td className="py-3 px-4">
        <div className="font-mono text-sm">{qr.slug}</div>
        {qr.label && <div className="text-xs text-white/50 mt-0.5">{qr.label}</div>}
      </td>
      <td className="py-3 px-4">
        <Badge className={`${meta.color} border`}>{meta.label}</Badge>
      </td>
      <td className="py-3 px-4 font-mono text-xs text-white/60 truncate max-w-[300px]">
        {qr.targetPath}
      </td>
      <td className="py-3 px-4 text-right">
        <div className="font-semibold tabular-nums">{qr.scansTotal}</div>
        {qr.lastScanAt && (
          <div className="text-[10px] text-white/40 mt-0.5">
            {new Date(qr.lastScanAt).toLocaleString('de-DE', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        )}
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={copyUrl} title="URL kopieren">
            <Copy className="w-3.5 h-3.5" />
          </Button>
          <a href={fullUrl} target="_blank" rel="noreferrer">
            <Button size="sm" variant="ghost" title="In neuem Tab öffnen">
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </a>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost" title="QR als Bild herunterladen">
                <Download className="w-3.5 h-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-neutral-950 border-white/10">
              <DropdownMenuItem onClick={() => downloadImage('svg')} className="gap-2">
                <Download className="w-3.5 h-3.5" /> SVG (skalierbar, Druck)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => downloadImage('png', 1024)} className="gap-2">
                <Download className="w-3.5 h-3.5" /> PNG 1024 (Social)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => downloadImage('png', 2048)} className="gap-2">
                <Download className="w-3.5 h-3.5" /> PNG 2048 (hoch-auflösend)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => toggle.mutate({ slug: qr.slug, active: !qr.active })}
            title={qr.active ? 'Deaktivieren' : 'Reaktivieren'}
          >
            {qr.active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" title="Slug rotieren">
                <RotateCw className="w-3.5 h-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-neutral-950 border-white/10 text-white">
              <AlertDialogHeader>
                <AlertDialogTitle>Slug rotieren?</AlertDialogTitle>
                <AlertDialogDescription className="text-white/60">
                  Der neue Slug ersetzt den alten <span className="font-mono">{qr.slug}</span>.
                  Bisherige {qr.scansTotal} Scans bleiben erhalten, aber alle gedruckten
                  Codes mit dem alten Slug werden ungültig.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-emerald-500 hover:bg-emerald-600"
                  onClick={async () => {
                    const updated = await rotate.mutateAsync(qr.slug);
                    toast.success(`Neuer Slug: ${updated.slug}`);
                  }}
                >
                  Jetzt rotieren
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </td>
    </motion.tr>
  );
}

export function Qr() {
  const { token } = useAdminToken();
  const [filter, setFilter] = useState<QrCode['type'] | 'all'>('all');
  const { data: qrs, isLoading } = useAdminQrList(token, filter === 'all' ? undefined : filter);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight mb-1">QR-Hub</h2>
          <p className="text-sm text-white/50">
            Universelle QR-Codes für Marketing (Flyer, Plakat, Karton), Social Media und optional Tischbestellungen.
          </p>
        </div>
        <CreateDialog token={token} />
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className="text-white/40 mr-1">Filter:</span>
        {(['all', 'flyer', 'karton', 'poster', 'social', 'table', 'custom'] as const).map(t => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`
              px-3 py-1 rounded-full border transition
              ${filter === t
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                : 'border-white/10 text-white/50 hover:text-white hover:border-white/20'}
            `}
          >
            {t === 'all' ? 'Alle' : TYPE_META[t as QrCode['type']].label}
          </button>
        ))}
      </div>

      <Card className="bg-white/[0.02] border-white/10 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-white/40 text-sm">Lade QR-Codes…</div>
        ) : !qrs || qrs.length === 0 ? (
          <div className="p-16 text-center">
            <QrIcon className="w-8 h-8 text-white/20 mx-auto mb-3" />
            <p className="text-sm text-white/50 mb-1">Noch keine QR-Codes</p>
            <p className="text-xs text-white/30">
              Erstelle deinen ersten Code oben rechts — für Flyer, Pizzakartons, Tische, alles.
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs text-white/40 uppercase tracking-wider border-b border-white/10">
                <th className="py-3 px-4 font-medium">Slug / Bezeichnung</th>
                <th className="py-3 px-4 font-medium">Typ</th>
                <th className="py-3 px-4 font-medium">Ziel</th>
                <th className="py-3 px-4 font-medium text-right">Scans</th>
                <th className="py-3 px-4" />
              </tr>
            </thead>
            <tbody>
              {qrs.map(qr => (
                <QrRow key={qr.slug} qr={qr} token={token} />
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
