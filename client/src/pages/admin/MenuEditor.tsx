import { useState, useMemo } from 'react';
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
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Star,
  Save,
  X,
  UtensilsCrossed,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminToken } from '@/hooks/admin/useAdminToken';
import {
  type AdminProduct,
  useAdminCategories,
  useAdminProducts,
  useUpdateProduct,
  useDeleteProduct,
  useCreateProduct,
} from '@/hooks/admin/useMenu';

function centsToEuro(c: number): string {
  return (c / 100).toFixed(2).replace('.', ',');
}

function parseEuroInput(v: string): number | null {
  const cleaned = v.replace(/[^\d,\.]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const n = Math.round(parseFloat(cleaned) * 100);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function slugifyName(name: string, category?: string): string {
  const base = `${category ?? ''}-${name}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `item-${Date.now()}`;
}

function ProductRow({ product, token }: { product: AdminProduct; token: string | null }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(product.name);
  const [desc, setDesc] = useState(product.description ?? '');
  const [priceInput, setPriceInput] = useState(centsToEuro(product.basePrice));
  const update = useUpdateProduct(token);
  const del = useDeleteProduct(token);

  async function save() {
    const priceCents = parseEuroInput(priceInput);
    if (priceCents === null) {
      toast.error('Preis ungültig');
      return;
    }
    try {
      await update.mutateAsync({
        id: product.id,
        patch: {
          name: name.trim(),
          description: desc.trim() || null,
          basePrice: priceCents,
        },
      });
      toast.success('Gespeichert');
      setEditing(false);
    } catch (e) {
      toast.error(`Fehler: ${(e as Error).message}`);
    }
  }

  function cancel() {
    setName(product.name);
    setDesc(product.description ?? '');
    setPriceInput(centsToEuro(product.basePrice));
    setEditing(false);
  }

  if (editing) {
    return (
      <motion.div layout className="border-b border-white/5 px-4 py-3 bg-emerald-500/5">
        <div className="flex items-start gap-3">
          <div className="flex-1 space-y-2 min-w-0">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-black/40 border border-emerald-500/30 rounded px-2 py-1 text-sm font-medium focus:outline-none focus:border-emerald-500/60"
              placeholder="Name"
              autoFocus
            />
            <input
              value={desc}
              onChange={e => setDesc(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded px-2 py-1 text-xs focus:outline-none focus:border-emerald-500/60"
              placeholder="Beschreibung (optional)"
            />
          </div>
          <div className="flex items-center gap-1">
            <input
              value={priceInput}
              onChange={e => setPriceInput(e.target.value)}
              className="w-20 bg-black/40 border border-white/10 rounded px-2 py-1 text-sm text-right tabular-nums focus:outline-none focus:border-emerald-500/60"
            />
            <span className="text-sm text-white/50">€</span>
          </div>
          <div className="flex gap-1">
            <Button size="sm" className="bg-emerald-500 hover:bg-emerald-600 h-8 px-2" onClick={save} disabled={update.isPending}>
              <Save className="w-3.5 h-3.5" />
            </Button>
            <Button size="sm" variant="ghost" className="h-8 px-2" onClick={cancel}>
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      className={`border-b border-white/5 px-4 py-3 hover:bg-white/[0.02] transition ${!product.isAvailable && 'opacity-50'}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium">{product.name}</span>
            {product.isFeatured && (
              <Badge className="bg-orange-500/15 text-orange-300 border border-orange-500/30 h-5 text-[10px] gap-1">
                <Star className="w-2.5 h-2.5" />
                Featured
              </Badge>
            )}
            {product.hasVariants && (
              <Badge className="bg-blue-500/15 text-blue-300 border border-blue-500/30 h-5 text-[10px]">
                Varianten
              </Badge>
            )}
          </div>
          {product.description && (
            <div className="text-xs text-white/50 mt-0.5 line-clamp-2">{product.description}</div>
          )}
        </div>
        <div className="text-sm font-semibold tabular-nums">{centsToEuro(product.basePrice)} €</div>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => update.mutate({ id: product.id, patch: { isAvailable: !product.isAvailable } })}
            title={product.isAvailable ? 'Ausblenden' : 'Einblenden'}
          >
            {product.isAvailable ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => update.mutate({ id: product.id, patch: { isFeatured: !product.isFeatured } })}
            title={product.isFeatured ? 'Featured entfernen' : 'Als Featured markieren'}
          >
            <Star className={`w-3.5 h-3.5 ${product.isFeatured ? 'fill-orange-400 text-orange-400' : ''}`} />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)} title="Bearbeiten">
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" title="Löschen">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-neutral-950 border-white/10 text-white">
              <AlertDialogHeader>
                <AlertDialogTitle>"{product.name}" löschen?</AlertDialogTitle>
                <AlertDialogDescription className="text-white/60">
                  Das Gericht wird aus dem Menü entfernt. Bereits eingegangene Bestellungen
                  bleiben erhalten.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Abbrechen</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-red-500 hover:bg-red-600"
                  onClick={async () => {
                    await del.mutateAsync(product.id);
                    toast.success(`"${product.name}" gelöscht`);
                  }}
                >
                  Löschen
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </motion.div>
  );
}

function CreateProductDialog({
  token,
  categoryId,
  categoryName,
}: {
  token: string | null;
  categoryId: number;
  categoryName: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [desc, setDesc] = useState('');
  const mut = useCreateProduct(token);

  async function submit() {
    const priceCents = parseEuroInput(price);
    if (!name.trim() || priceCents === null) {
      toast.error('Name und Preis sind Pflicht');
      return;
    }
    try {
      const created = await mut.mutateAsync({
        categoryId,
        name: name.trim(),
        slug: slugifyName(name, categoryName),
        basePrice: priceCents,
        description: desc.trim() || undefined,
      });
      toast.success(`"${created.name}" angelegt`);
      setOpen(false);
      setName('');
      setPrice('');
      setDesc('');
    } catch (e) {
      toast.error(`Fehler: ${(e as Error).message}`);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="gap-1 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10">
          <Plus className="w-3.5 h-3.5" />
          Gericht
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-neutral-950 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Neues Gericht in "{categoryName}"</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Name *</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="z.B. Döner Kebap"
              autoFocus
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-md text-sm focus:outline-none focus:border-emerald-500/50"
            />
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Preis *</label>
            <div className="flex items-center gap-2">
              <input
                value={price}
                onChange={e => setPrice(e.target.value)}
                placeholder="8,50"
                className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-md text-sm text-right tabular-nums focus:outline-none focus:border-emerald-500/50"
              />
              <span className="text-sm text-white/50">€</span>
            </div>
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1.5 block">Beschreibung (optional)</label>
            <textarea
              value={desc}
              onChange={e => setDesc(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-md text-sm resize-none focus:outline-none focus:border-emerald-500/50"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Abbrechen
          </Button>
          <Button
            className="bg-emerald-500 hover:bg-emerald-600"
            onClick={submit}
            disabled={mut.isPending}
          >
            {mut.isPending ? 'Anlegen …' : 'Anlegen'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function MenuEditor() {
  const { token } = useAdminToken();
  const {
    data: categories,
    isLoading: catLoading,
    isError: catError,
    error: catErrorObj,
    refetch: refetchCategories,
  } = useAdminCategories(token);
  const {
    data: products,
    isLoading: prodLoading,
    isError: prodError,
    error: prodErrorObj,
    refetch: refetchProducts,
  } = useAdminProducts(token);
  const [filter, setFilter] = useState<'all' | 'available' | 'hidden'>('all');
  const [search, setSearch] = useState('');

  const grouped = useMemo(() => {
    if (!categories || !products) return [];
    return categories
      .filter(c => c.isActive)
      .map(cat => ({
        category: cat,
        products: products
          .filter(p => p.categoryId === cat.id)
          .filter(p => {
            if (filter === 'available' && !p.isAvailable) return false;
            if (filter === 'hidden' && p.isAvailable) return false;
            if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
            return true;
          }),
      }))
      .filter(g => g.products.length > 0 || filter === 'all');
  }, [categories, products, filter, search]);

  const totalProducts = products?.length ?? 0;
  const availableCount = products?.filter(p => p.isAvailable).length ?? 0;

  if (catLoading || prodLoading) {
    return (
      <Card className="p-12 text-center bg-white/[0.02] border-white/10 text-white/40 text-sm">
        Lade Menü …
      </Card>
    );
  }

  // PA-0 Admin Control Center (2026-11-15): vorher zeigte diese Seite bei einem
  // fehlgeschlagenen Request stillschweigend "0 Gerichte · 0 verfügbar · 0 Kategorien"
  // — ununterscheidbar von einem wirklich leeren Menü. Die Admin-Routen /api/admin/
  // categories und /api/admin/products lesen ausschließlich aus Supabase (Commerce-
  // Authority); ist dieses Projekt nicht erreichbar, muss das hier EHRLICH als Fehler
  // erscheinen, nicht als "0". Das Customer-Menü selbst ist davon nicht betroffen —
  // es läuft über einen separaten, bereits bestehenden lokalen Fallback.
  if (catError || prodError) {
    const message =
      (catErrorObj as Error | undefined)?.message ??
      (prodErrorObj as Error | undefined)?.message ??
      'Unbekannter Fehler';
    return (
      <Card className="p-12 text-center bg-red-500/5 border-red-500/20">
        <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-3" />
        <p className="text-sm font-medium text-red-300">Menüdaten nicht erreichbar</p>
        <p className="text-xs text-white/40 mt-1 max-w-md mx-auto">
          Die Menü-Datenbank (Supabase) antwortet nicht: {message}. Das ist NICHT dasselbe wie
          ein leeres Menü — die echten Gerichte/Kategorien sind vermutlich vorhanden, aber von
          hier aus gerade nicht einsehbar/bearbeitbar. Das öffentliche Kunden-Menü ist davon
          unabhängig und zeigt weiterhin die zuletzt bekannten Daten.
        </p>
        <Button
          size="sm"
          variant="outline"
          className="mt-4 border-white/10"
          onClick={() => {
            refetchCategories();
            refetchProducts();
          }}
        >
          Erneut versuchen
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight mb-1">Menü-Editor</h2>
          <p className="text-sm text-white/50">
            {totalProducts} Gerichte · {availableCount} verfügbar · {categories?.length ?? 0} Kategorien
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Suche …"
            className="px-3 py-1.5 bg-white/[0.03] border border-white/10 rounded-md text-sm focus:outline-none focus:border-white/20 w-56"
          />
          <Select value={filter} onValueChange={v => setFilter(v as typeof filter)}>
            <SelectTrigger className="w-40 bg-white/[0.03] border-white/10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-neutral-950 border-white/10">
              <SelectItem value="all">Alle</SelectItem>
              <SelectItem value="available">Verfügbar</SelectItem>
              <SelectItem value="hidden">Ausgeblendet</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {grouped.length === 0 ? (
        <Card className="p-16 text-center bg-white/[0.02] border-white/10">
          <UtensilsCrossed className="w-8 h-8 text-white/20 mx-auto mb-3" />
          <p className="text-sm text-white/50">Keine Gerichte gefunden</p>
        </Card>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {grouped.map(({ category, products: items }) => (
              <motion.div key={category.id} layout>
                <Card className="bg-white/[0.02] border-white/10 overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/10 bg-white/[0.02] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <h3 className="text-sm font-semibold">{category.name}</h3>
                      <span className="text-xs text-white/40">{items.length} Gerichte</span>
                    </div>
                    <CreateProductDialog token={token} categoryId={category.id} categoryName={category.name} />
                  </div>
                  <div>
                    {items.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-white/30">
                        Keine Gerichte — oben rechts „Gericht" klicken, um eins anzulegen.
                      </div>
                    ) : (
                      items.map(p => <ProductRow key={p.id} product={p} token={token} />)
                    )}
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
