import { useState, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UtensilsCrossed,
  Camera,
  Sparkles,
  CheckCircle2,
  X,
  Pencil,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import {
  type MenuDraft,
  type MenuCategoryDraft,
  type MenuItemDraft,
  useMenuExtract,
  useMenuCommit,
} from '@/hooks/admin/useMenuImport';

function formatEuro(cents: number): string {
  return (cents / 100).toFixed(2) + ' €';
}

function parseEuroInput(v: string): number | null {
  const trimmed = v.replace(',', '.').replace(/[^\d.]/g, '');
  if (!trimmed) return null;
  const n = Math.round(parseFloat(trimmed) * 100);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function MenuImport() {
  const { token } = useAdminToken();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [draft, setDraft] = useState<MenuDraft | null>(null);
  const [committed, setCommitted] = useState<{
    categoriesInserted: number;
    productsInserted: number;
    namespace: string;
  } | null>(null);
  const extract = useMenuExtract(token);
  const commit = useMenuCommit(token);

  async function handleFile(file: File) {
    setPreview(URL.createObjectURL(file));
    setDraft(null);
    setCommitted(null);
    try {
      const result = await extract.mutateAsync(file);
      setDraft(result);
      toast.success(
        `${result.categories.length} Kategorien · ${result.categories.reduce((s, c) => s + c.items.length, 0)} Gerichte erkannt`
      );
    } catch (e) {
      toast.error(`KI-Analyse fehlgeschlagen: ${(e as Error).message}`);
    }
  }

  async function handleCommit() {
    if (!draft) return;
    const namespace = `ai-${Date.now().toString(36)}`;
    try {
      const result = await commit.mutateAsync({ draft, namespace });
      setCommitted(result);
      toast.success(
        `${result.categoriesInserted} Kategorien · ${result.productsInserted} Gerichte live.`
      );
    } catch (e) {
      toast.error(`Übernehmen fehlgeschlagen: ${(e as Error).message}`);
    }
  }

  function updateItem(
    catIdx: number,
    itemIdx: number,
    patch: Partial<MenuItemDraft>
  ) {
    if (!draft) return;
    const next = structuredClone(draft);
    next.categories[catIdx].items[itemIdx] = {
      ...next.categories[catIdx].items[itemIdx],
      ...patch,
    };
    setDraft(next);
  }

  function removeItem(catIdx: number, itemIdx: number) {
    if (!draft) return;
    const next = structuredClone(draft);
    next.categories[catIdx].items.splice(itemIdx, 1);
    if (next.categories[catIdx].items.length === 0) {
      next.categories.splice(catIdx, 1);
    }
    setDraft(next);
  }

  function updateCategory(catIdx: number, name: string) {
    if (!draft) return;
    const next = structuredClone(draft);
    next.categories[catIdx].name = name;
    setDraft(next);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight mb-1">Menü-Import</h2>
        <p className="text-sm text-white/50">
          Foto deiner gedruckten Speisekarte hochladen — KI erkennt Kategorien, Gerichte und Preise.
          Du überprüfst, editierst und übernimmst ins Live-Menü.
        </p>
      </div>

      {!draft && !committed && (
        <Card
          className={`
            p-12 bg-white/[0.02] border-white/10 border-dashed transition
            ${extract.isPending ? 'opacity-60' : 'hover:border-emerald-500/40 cursor-pointer'}
          `}
          onClick={() => !extract.isPending && fileInputRef.current?.click()}
          onDrop={async e => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (file) await handleFile(file);
          }}
          onDragOver={e => e.preventDefault()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={async e => {
              const file = e.target.files?.[0];
              if (file) await handleFile(file);
            }}
          />
          <div className="text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
              {extract.isPending ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                >
                  <Sparkles className="w-6 h-6 text-emerald-400" />
                </motion.div>
              ) : (
                <Camera className="w-6 h-6 text-emerald-400" />
              )}
            </div>
            <h3 className="text-lg font-medium mb-1">
              {extract.isPending ? 'KI analysiert die Karte …' : 'Foto der Speisekarte hochladen'}
            </h3>
            <p className="text-xs text-white/50 max-w-sm mx-auto">
              {extract.isPending
                ? 'Claude Vision extrahiert Kategorien, Gerichte und Preise. Das dauert 10–40 Sekunden.'
                : 'JPG, PNG oder WebP bis 10 MB. Datei hierher ziehen oder klicken.'}
            </p>
          </div>
        </Card>
      )}

      {preview && draft && (
        <div className="grid md:grid-cols-[300px,1fr] gap-6">
          <div>
            <div className="sticky top-4">
              <img
                src={preview}
                alt="Speisekarte"
                className="w-full rounded-lg border border-white/10 shadow-2xl"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraft(null);
                  setPreview(null);
                }}
                className="w-full mt-3 text-white/50"
              >
                Anderes Foto wählen
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <Sparkles className="w-3 h-3 mr-1" />
                  KI-Entwurf
                </Badge>
                <span className="text-xs text-white/50">
                  {draft.categories.length} Kategorien · {draft.categories.reduce((s, c) => s + c.items.length, 0)} Gerichte
                </span>
              </div>
              <Button
                className="bg-emerald-500 hover:bg-emerald-600 gap-2"
                disabled={commit.isPending || draft.categories.length === 0}
                onClick={handleCommit}
              >
                <CheckCircle2 className="w-4 h-4" />
                {commit.isPending ? 'Übernehmen …' : 'Ins Menü übernehmen'}
              </Button>
            </div>

            <AnimatePresence>
              {draft.categories.map((cat, ci) => (
                <motion.div
                  key={ci}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Card className="bg-white/[0.02] border-white/10 overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-white/5 bg-white/[0.02] flex items-center gap-2">
                      <Pencil className="w-3.5 h-3.5 text-white/30" />
                      <input
                        value={cat.name}
                        onChange={e => updateCategory(ci, e.target.value)}
                        className="bg-transparent font-semibold text-sm focus:outline-none flex-1"
                      />
                      <span className="text-xs text-white/40">{cat.items.length}</span>
                    </div>
                    <div className="divide-y divide-white/5">
                      {cat.items.map((item, ii) => (
                        <div key={ii} className="px-4 py-3 flex items-start gap-3">
                          <div className="flex-1 space-y-1.5 min-w-0">
                            <input
                              value={item.name}
                              onChange={e => updateItem(ci, ii, { name: e.target.value })}
                              className="w-full bg-transparent text-sm font-medium focus:outline-none"
                            />
                            <input
                              value={item.description ?? ''}
                              placeholder="Beschreibung (optional)"
                              onChange={e =>
                                updateItem(ci, ii, {
                                  description: e.target.value || undefined,
                                })
                              }
                              className="w-full bg-transparent text-xs text-white/50 placeholder:text-white/20 focus:outline-none"
                            />
                            {item.variants && item.variants.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1">
                                {item.variants.map((v, vi) => (
                                  <span
                                    key={vi}
                                    className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/60 tabular-nums"
                                  >
                                    {v.label} · {formatEuro(v.priceCents)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <input
                            type="text"
                            value={formatEuro(item.priceCents).replace(' €', '')}
                            onChange={e => {
                              const cents = parseEuroInput(e.target.value);
                              if (cents !== null) updateItem(ci, ii, { priceCents: cents });
                            }}
                            className="w-20 bg-transparent text-sm font-semibold text-right tabular-nums focus:outline-none"
                          />
                          <span className="text-sm text-white/50">€</span>
                          <button
                            onClick={() => removeItem(ci, ii)}
                            className="text-white/30 hover:text-red-400 transition p-1"
                            title="Entfernen"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {committed && (
        <Card className="p-8 bg-emerald-500/5 border-emerald-500/30">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-emerald-100 mb-1">Übernommen.</h3>
              <p className="text-sm text-emerald-200/70 mb-4">
                {committed.categoriesInserted} Kategorien · {committed.productsInserted} Gerichte
                sind jetzt im Kunden-Menü live.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" className="border-emerald-500/30" onClick={() => {
                  setDraft(null);
                  setPreview(null);
                  setCommitted(null);
                }}>
                  Weiteres Foto hochladen
                </Button>
                <a href="/" target="_blank" rel="noreferrer">
                  <Button className="bg-emerald-500 hover:bg-emerald-600 gap-2">
                    <UtensilsCrossed className="w-4 h-4" />
                    Menü ansehen
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
