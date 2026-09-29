import { useEffect, useId, useMemo, useState } from 'react';
import { Plus, Save, Trash2, RotateCcw, Truck, Clock, Power } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import { SettingsError, useSaveShopSettings, useShopSettings } from '@/hooks/admin/useShopSettings';
import type { ShopSettings } from '@shared/settings';

const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Anzeige Mo–So

export const centsToEuro = (c: number) => (c / 100).toFixed(2).replace('.', ',');
export function euroToCents(v: string): number | null {
  const s = v.trim().replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

type Draft = Omit<ShopSettings, 'minOrderCents' | 'deliveryFeeCents' | 'freeDeliveryThresholdCents' | 'maxRouteKm' | 'etaMinMinutes' | 'etaMaxMinutes'> & {
  minOrder: string; deliveryFee: string; freeThreshold: string; maxRouteKm: string; etaMin: string; etaMax: string;
};

const toDraft = (s: ShopSettings): Draft => ({
  ...s,
  minOrder: centsToEuro(s.minOrderCents),
  deliveryFee: centsToEuro(s.deliveryFeeCents),
  freeThreshold: centsToEuro(s.freeDeliveryThresholdCents),
  maxRouteKm: String(s.maxRouteKm).replace('.', ','),
  etaMin: String(s.etaMinMinutes),
  etaMax: String(s.etaMaxMinutes),
});

/** Draft → Settings. Liefert Feldfehler statt zu raten. */
function fromDraft(d: Draft): { settings?: ShopSettings; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const money = (key: string, v: string) => {
    const c = euroToCents(v);
    if (c === null) errors[key] = 'Betrag wie 14,00 eingeben';
    return c ?? 0;
  };
  const int = (key: string, v: string) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n <= 0) errors[key] = 'Ganze Minuten eingeben';
    return n;
  };
  const km = Number(d.maxRouteKm.replace(',', '.'));
  if (!Number.isFinite(km) || km <= 0) errors.maxRouteKm = 'Kilometer wie 14 oder 12,5 eingeben';
  const settings: ShopSettings = {
    minOrderCents: money('minOrderCents', d.minOrder),
    deliveryFeeCents: money('deliveryFeeCents', d.deliveryFee),
    freeDeliveryThresholdCents: money('freeDeliveryThresholdCents', d.freeThreshold),
    maxRouteKm: km,
    etaMinMinutes: int('etaMinMinutes', d.etaMin),
    etaMaxMinutes: int('etaMaxMinutes', d.etaMax),
    openingHours: d.openingHours,
    deliveryPaused: d.deliveryPaused,
    orderingPaused: d.orderingPaused,
  };
  if (!errors.etaMinMinutes && !errors.etaMaxMinutes && settings.etaMaxMinutes < settings.etaMinMinutes) {
    errors.etaMaxMinutes = 'Muss mindestens so groß sein wie die minimale Zeit';
  }
  return Object.keys(errors).length ? { errors } : { settings, errors };
}

function Field({ label, suffix, hint, value, onChange, error, inputMode = 'decimal' }: {
  label: string; suffix: string; hint?: string; value: string; onChange: (v: string) => void;
  error?: string; inputMode?: 'decimal' | 'numeric';
}) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-err` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm text-white/85 mb-1.5">{label}</label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          inputMode={inputMode}
          value={value}
          onChange={e => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="w-full bg-black/60 text-white px-3 py-2.5 text-base outline-none border border-white/20 focus-visible:border-[#C8A951] focus-visible:ring-2 focus-visible:ring-[#C8A951]/50 aria-[invalid=true]:border-red-400"
        />
        <span className="text-white/75 text-sm w-10" aria-hidden="true">{suffix}</span>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-white/70">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof Truck; title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5 sm:p-6 bg-[#0a0a0a] border-[rgba(200,169,81,0.2)]">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-[#C8A951] mb-4">
        <Icon className="w-5 h-5" aria-hidden="true" /> {title}
      </h2>
      {children}
    </Card>
  );
}

export function Settings() {
  const { token } = useAdminToken();
  const query = useShopSettings(token);
  const save = useSaveShopSettings(token);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (query.data && !draft) setDraft(toDraft(query.data.settings));
  }, [query.data, draft]);

  const dirty = useMemo(
    () => !!draft && !!query.data && JSON.stringify(toDraft(query.data.settings)) !== JSON.stringify(draft),
    [draft, query.data],
  );

  if (query.isError) {
    return (
      <div role="alert" className="p-6 text-red-300">
        Einstellungen konnten nicht geladen werden.{' '}
        <Button variant="outline" size="sm" onClick={() => query.refetch()}>Erneut versuchen</Button>
      </div>
    );
  }
  if (query.isLoading || !draft) {
    return <p role="status" className="text-white/80 p-6">Lade Einstellungen…</p>;
  }

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft(d => (d ? { ...d, [k]: v } : d));
  const setDay = (day: number, slots: Draft['openingHours'][number]) =>
    setDraft(d => (d ? { ...d, openingHours: d.openingHours.map((s, i) => (i === day ? slots : s)) } : d));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft || !query.data) return;
    const { settings, errors: fieldErrors } = fromDraft(draft);
    setErrors(fieldErrors);
    if (!settings) {
      toast.error('Bitte markierte Felder prüfen.');
      return;
    }
    try {
      const saved = await save.mutateAsync({ settings, version: query.data.version });
      setDraft(toDraft(saved.settings));
      toast.success('Gespeichert – gilt sofort für neue Bestellungen.');
    } catch (err) {
      if (err instanceof SettingsError && err.status === 409) {
        toast.error('Jemand hat inzwischen geändert. Neuer Stand wird geladen.');
        setDraft(null);
        await query.refetch();
      } else if (err instanceof SettingsError && err.issues.length) {
        setErrors(Object.fromEntries(err.issues.map(i => [i.path, i.message])));
        toast.error('Server hat Eingaben abgelehnt.');
      } else {
        toast.error(err instanceof Error ? err.message : 'Speichern fehlgeschlagen');
      }
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <header>
        <h1 className="text-2xl font-bold text-white">Preise &amp; Lieferung</h1>
        <p className="text-sm text-white/75 mt-1">
          Änderungen gelten sofort für Warenkorb, Checkout und Serverprüfung. Produktpreise pflegst du im Menü-Editor.
          {query.data?.updatedAt && <> Zuletzt gespeichert: {new Date(query.data.updatedAt).toLocaleString('de-DE')}.</>}
        </p>
      </header>

      <Section icon={Power} title="Notschalter">
        <div className="space-y-4">
          <SwitchRow
            label="Online-Bestellung pausieren"
            hint="Zum Beispiel bei Überlastung. Die Seite bleibt sichtbar, Bestellen ist gesperrt."
            checked={draft.orderingPaused}
            onChange={v => set('orderingPaused', v)}
          />
          <SwitchRow
            label="Lieferung pausieren (nur Abholung)"
            hint="Zum Beispiel wenn kein Fahrer frei ist."
            checked={draft.deliveryPaused}
            onChange={v => set('deliveryPaused', v)}
          />
        </div>
      </Section>

      <Section icon={Truck} title="Lieferung & Gebühren">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mindestbestellwert (Lieferung)" suffix="€" value={draft.minOrder}
            onChange={v => set('minOrder', v)} error={errors.minOrderCents} hint="Gilt nicht für Abholung." />
          <Field label="Liefergebühr" suffix="€" value={draft.deliveryFee}
            onChange={v => set('deliveryFee', v)} error={errors.deliveryFeeCents} />
          <Field label="Kostenlose Lieferung ab" suffix="€" value={draft.freeThreshold}
            onChange={v => set('freeThreshold', v)} error={errors.freeDeliveryThresholdCents} hint="0,00 = immer Liefergebühr." />
          <Field label="Liefergebiet: maximale Fahrstrecke" suffix="km" value={draft.maxRouteKm}
            onChange={v => set('maxRouteKm', v)} error={errors.maxRouteKm} hint="Straßenkilometer ab Inselgasse 3." />
          <Field label="Lieferzeit von" suffix="Min." inputMode="numeric" value={draft.etaMin}
            onChange={v => set('etaMin', v)} error={errors.etaMinMinutes} />
          <Field label="Lieferzeit bis" suffix="Min." inputMode="numeric" value={draft.etaMax}
            onChange={v => set('etaMax', v)} error={errors.etaMaxMinutes} hint="Wird Kunden als Schätzung angezeigt." />
        </div>
      </Section>

      <Section icon={Clock} title="Öffnungszeiten">
        <p className="text-sm text-white/75 mb-4">Bis zu 3 Zeitfenster pro Tag. Über Mitternacht geht, z. B. 18:00–02:00.</p>
        <ul className="divide-y divide-white/10">
          {WEEK_ORDER.map(day => (
            <DayRow key={day} day={day} slots={draft.openingHours[day]} onChange={slots => setDay(day, slots)}
              error={Object.entries(errors).find(([k]) => k.startsWith(`openingHours.${day}`))?.[1]} />
          ))}
        </ul>
      </Section>

      <div className="sticky bottom-0 z-30 -mx-4 sm:mx-0 border-t border-white/10 bg-black/90 backdrop-blur px-4 py-3">
        <div className="flex flex-wrap items-center justify-end gap-3">
          <p className="mr-auto text-sm text-white/80" aria-live="polite">
            {dirty ? 'Ungespeicherte Änderungen' : 'Alles gespeichert'}
          </p>
          <Button type="button" variant="outline" disabled={!dirty || save.isPending}
            onClick={() => { setDraft(toDraft(query.data!.settings)); setErrors({}); }}>
            <RotateCcw className="w-4 h-4 mr-2" aria-hidden="true" /> Verwerfen
          </Button>
          <Button type="submit" disabled={!dirty || save.isPending} className="bg-[#C8A951] text-black hover:bg-[#d8b95f]">
            <Save className="w-4 h-4 mr-2" aria-hidden="true" /> {save.isPending ? 'Speichere…' : 'Speichern'}
          </Button>
        </div>
      </div>
    </form>
  );
}

function SwitchRow({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-white font-medium">{label}</label>
        <p id={`${id}-hint`} className="text-xs text-white/70 mt-0.5">{hint}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={`${id}-hint`} />
    </div>
  );
}

type Slot = { open: string; close: string };

function DayRow({ day, slots, onChange, error }: { day: number; slots: Slot[]; onChange: (s: Slot[]) => void; error?: string }) {
  const groupId = useId();
  const update = (i: number, patch: Partial<Slot>) => onChange(slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <li className="py-3 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
      <span id={groupId} className="w-28 shrink-0 text-white font-medium pt-2">{DAYS[day]}</span>
      <div className="flex-1 space-y-2" role="group" aria-labelledby={groupId}>
        {slots.length === 0 && <p className="text-white/70 text-sm pt-2">Ruhetag</p>}
        {slots.map((s, i) => (
          <div key={i} className="flex items-center gap-2 flex-wrap">
            <label className="sr-only" htmlFor={`${groupId}-o${i}`}>{DAYS[day]} Fenster {i + 1} öffnet</label>
            <input id={`${groupId}-o${i}`} type="time" value={s.open} onChange={e => update(i, { open: e.target.value })}
              className="bg-black/60 text-white px-2 py-2 border border-white/20 focus-visible:ring-2 focus-visible:ring-[#C8A951]/50 outline-none" />
            <span className="text-white/70" aria-hidden="true">–</span>
            <label className="sr-only" htmlFor={`${groupId}-c${i}`}>{DAYS[day]} Fenster {i + 1} schließt</label>
            <input id={`${groupId}-c${i}`} type="time" value={s.close} onChange={e => update(i, { close: e.target.value })}
              className="bg-black/60 text-white px-2 py-2 border border-white/20 focus-visible:ring-2 focus-visible:ring-[#C8A951]/50 outline-none" />
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(slots.filter((_, j) => j !== i))}
              aria-label={`${DAYS[day]} Fenster ${i + 1} entfernen`}>
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        ))}
        {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
      </div>
      {slots.length < 3 && (
        <Button type="button" variant="outline" size="sm" className="self-start"
          onClick={() => onChange([...slots, { open: '11:00', close: '22:00' }])}>
          <Plus className="w-4 h-4 mr-1" aria-hidden="true" /> Zeitfenster
        </Button>
      )}
    </li>
  );
}
