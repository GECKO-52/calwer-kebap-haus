import { useState, useEffect, useCallback } from 'react'
import { staffFetch } from '@/lib/staffFetch';
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Plus, Trash2, Pencil, Tag, ToggleLeft, ToggleRight, AlertTriangle,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Deal } from '@shared/deals'
import { formatDealPrice } from '@shared/deals'

export function Deals() {
  const [deals, setDeals] = useState<Deal[]>([])
  const [loading, setLoading] = useState(true)
  // PA-0 Admin Control Center (2026-11-15): vorher verschwand jeder Fetch-Fehler
  // lautlos im catch-Block und die Seite zeigte "Noch keine Deals angelegt" — exakt
  // dieselbe Lüge wie beim Menü-Editor, nur dass /api/admin/deals hier tatsächlich
  // lokal (nicht Supabase) läuft und aktuell wirklich leer ist. Trotzdem: eine
  // zukünftige Störung muss sichtbar bleiben, nicht als "0 Deals" erscheinen.
  const [loadError, setLoadError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)

  const [form, setForm] = useState({
    title: '',
    description: '',
    discountType: 'fixed_price' as Deal['discountType'],
    discountValue: '',
    productIds: '',
    validFrom: '',
    validUntil: '',
    sortOrder: '0',
  })

  const fetchDeals = useCallback(async () => {
    setLoadError(null)
    try {
      const res = await staffFetch('/api/admin/deals')
      if (!res.ok) {
        setLoadError(`Deals konnten nicht geladen werden (HTTP ${res.status})`)
        setLoading(false)
        return
      }
      setDeals(await res.json())
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Deals konnten nicht geladen werden')
    }
    setLoading(false)
  }, [])

  useEffect(() => { fetchDeals() }, [fetchDeals])

  function resetForm() {
    setForm({ title: '', description: '', discountType: 'fixed_price', discountValue: '', productIds: '', validFrom: '', validUntil: '', sortOrder: '0' })
    setEditId(null)
    setShowForm(false)
  }

  function editDeal(deal: Deal) {
    setForm({
      title: deal.title,
      description: deal.description,
      discountType: deal.discountType,
      discountValue: String(deal.discountValue),
      productIds: deal.productIds.join(', '),
      validFrom: deal.validFrom ?? '',
      validUntil: deal.validUntil ?? '',
      sortOrder: String(deal.sortOrder),
    })
    setEditId(deal.id)
    setShowForm(true)
  }

  async function saveDeal(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim() || !form.discountValue) {
      toast.error('Titel und Preis/Rabatt sind Pflichtfelder')
      return
    }

    const body: Deal = {
      id: editId ?? `deal-${Date.now()}`,
      title: form.title.trim(),
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      productIds: form.productIds.split(',').map(s => Number(s.trim())).filter(Boolean),
      active: true,
      validFrom: form.validFrom || undefined,
      validUntil: form.validUntil || undefined,
      sortOrder: Number(form.sortOrder) || 0,
    }

    const url = editId ? `/api/admin/deals/${editId}` : '/api/admin/deals'
    const method = editId ? 'PATCH' : 'POST'

    const res = await staffFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (res.ok) {
      toast.success(editId ? 'Deal aktualisiert' : 'Deal erstellt')
      resetForm()
      fetchDeals()
    } else {
      const body = await res.json().catch(() => null)
      toast.error(body?.error ? `Fehler: ${body.error}` : `Fehler beim Speichern (HTTP ${res.status})`)
    }
  }

  async function toggleActive(deal: Deal) {
    const res = await staffFetch(`/api/admin/deals/${deal.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !deal.active }),
    })
    if (res.ok) {
      toast.success(deal.active ? 'Deal deaktiviert' : 'Deal aktiviert')
      fetchDeals()
    }
  }

  async function deleteDeal(id: string) {
    const res = await staffFetch(`/api/admin/deals/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Deal gelöscht')
      fetchDeals()
    }
  }

  if (loading) return <div className="text-white/50 text-center py-12">Laden...</div>

  if (loadError) {
    return (
      <Card className="p-12 text-center bg-red-500/5 border-red-500/20">
        <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-3" />
        <p className="text-sm font-medium text-red-300">Deals nicht erreichbar</p>
        <p className="text-xs text-white/40 mt-1">{loadError}</p>
        <Button size="sm" variant="outline" className="mt-4 border-white/10" onClick={fetchDeals}>
          Erneut versuchen
        </Button>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Sparmenü / Deals</h2>
          <p className="text-sm text-white/50 mt-1">Angebote verwalten, die Kunden in der App sehen</p>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(true) }} className="gap-2 bg-emerald-500 hover:bg-emerald-600">
          <Plus className="w-4 h-4" />
          Neuer Deal
        </Button>
      </div>

      {showForm && (
        <Card className="p-6 bg-white/5 border-white/10">
          <h3 className="text-lg font-semibold mb-4">{editId ? 'Deal bearbeiten' : 'Neuer Deal'}</h3>
          <form onSubmit={saveDeal} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Titel *</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="z.B. Döner + Cola Spar-Menü" className="bg-black/40 border-white/10" />
            </div>
            <div className="col-span-2">
              <Label>Beschreibung</Label>
              <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Kurze Beschreibung für den Kunden" className="bg-black/40 border-white/10" />
            </div>
            <div>
              <Label>Rabatt-Typ</Label>
              <select
                value={form.discountType}
                onChange={e => setForm(f => ({ ...f, discountType: e.target.value as Deal['discountType'] }))}
                className="w-full px-3 py-2 bg-black/40 border border-white/10 rounded-lg text-sm"
              >
                <option value="fixed_price">Festpreis (in Cent)</option>
                <option value="percent_off">Prozent-Rabatt</option>
                <option value="free_item">Gratis-Artikel</option>
              </select>
            </div>
            <div>
              <Label>{form.discountType === 'percent_off' ? 'Rabatt (%)' : form.discountType === 'free_item' ? 'Wert (0)' : 'Preis (in Cent)'}</Label>
              <Input type="number" value={form.discountValue} onChange={e => setForm(f => ({ ...f, discountValue: e.target.value }))} placeholder="z.B. 750 für 7,50€" className="bg-black/40 border-white/10" />
            </div>
            <div>
              <Label>Gültig ab (optional)</Label>
              <Input type="datetime-local" value={form.validFrom} onChange={e => setForm(f => ({ ...f, validFrom: e.target.value }))} className="bg-black/40 border-white/10" />
            </div>
            <div>
              <Label>Gültig bis (optional)</Label>
              <Input type="datetime-local" value={form.validUntil} onChange={e => setForm(f => ({ ...f, validUntil: e.target.value }))} className="bg-black/40 border-white/10" />
            </div>
            <div>
              <Label>Produkt-IDs (kommagetrennt)</Label>
              <Input value={form.productIds} onChange={e => setForm(f => ({ ...f, productIds: e.target.value }))} placeholder="z.B. 1, 5" className="bg-black/40 border-white/10" />
            </div>
            <div>
              <Label>Sortierung</Label>
              <Input type="number" value={form.sortOrder} onChange={e => setForm(f => ({ ...f, sortOrder: e.target.value }))} className="bg-black/40 border-white/10" />
            </div>
            <div className="col-span-2 flex gap-3">
              <Button type="submit" className="bg-emerald-500 hover:bg-emerald-600">Speichern</Button>
              <Button type="button" variant="ghost" onClick={resetForm}>Abbrechen</Button>
            </div>
          </form>
        </Card>
      )}

      {deals.length === 0 ? (
        <Card className="p-12 bg-white/5 border-white/10 text-center">
          <Tag className="w-12 h-12 text-white/20 mx-auto mb-4" />
          <p className="text-white/50">Noch keine Deals angelegt</p>
          <p className="text-sm text-white/30 mt-1">Erstelle dein erstes Sparmenü-Angebot</p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {deals.map(deal => (
            <Card key={deal.id} className={`p-4 border-white/10 flex items-center gap-4 ${deal.active ? 'bg-white/5' : 'bg-white/[0.02] opacity-60'}`}>
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
                <Tag className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{deal.title}</div>
                <div className="text-sm text-white/50">{deal.description}</div>
                <div className="text-xs text-emerald-400 mt-1 font-mono">{formatDealPrice(deal)}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button size="icon" variant="ghost" onClick={() => toggleActive(deal)} title={deal.active ? 'Deaktivieren' : 'Aktivieren'}>
                  {deal.active ? <ToggleRight className="w-5 h-5 text-emerald-400" /> : <ToggleLeft className="w-5 h-5 text-white/30" />}
                </Button>
                <Button size="icon" variant="ghost" onClick={() => editDeal(deal)}>
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button size="icon" variant="ghost" className="text-red-400 hover:bg-red-500/10" onClick={() => deleteDeal(deal.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
