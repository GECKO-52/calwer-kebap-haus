import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useState, type CSSProperties } from "react";

/**
 * Slice 1, Phase C: gemeinsame Presentation für Produkte, die ausschließlich eine
 * Extras-Auswahl ohne Größenwahl brauchen (Calzone, Pide). Vorher waren
 * CalzoneConfigDialog.tsx und PideConfigDialog.tsx bis auf Titel/Akzentfarbe
 * byte-identisch, inklusive zweimal unabhängig hardcodierter Extra-Preis-Listen.
 * Die Extras kommen jetzt als Prop aus dem Produktkatalog (server/menu-data.ts via
 * shared/configurator.ts), nicht mehr aus einer dialog-lokalen Konstante.
 */
export interface ExtrasOnlyConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Grundpreis für die Live-Gesamtpreis-Anzeige im Bottom-Action (PA-0 Owner UX
   * Direction #8). Preis bleibt Display-Feedback — Server validiert autoritativ. */
  basePrice: number;
  extras: { name: string; price: number }[];
  /** Rohe, unformatierte Extra-Namen — Preis-Formatierung übernimmt der Aufrufer via shared/configurator. */
  onComplete: (config: { extras: string[] }) => void;
}

// PA-0 Owner UX Direction #6/#7: vorher text-emerald-600/bg-emerald-600 — widersprach
// der Schwarz/Gold-Marke. Gold statt eine zweite Farbwelt/Designsystem einzuführen.
const GOLD = "#C8A951";

export function ExtrasOnlyConfigDialog({
  open,
  onOpenChange,
  title,
  basePrice,
  extras,
  onComplete,
}: ExtrasOnlyConfigDialogProps) {
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);

  const toggleExtra = (name: string) => {
    setSelectedExtras(prev => (prev.includes(name) ? prev.filter(e => e !== name) : [...prev, name]));
  };

  const extrasPrice = selectedExtras.reduce((sum, name) => {
    const extra = extras.find(e => e.name === name);
    return sum + (extra?.price ?? 0);
  }, 0);
  const totalPrice = basePrice + extrasPrice;

  const handleComplete = () => {
    onComplete({ extras: selectedExtras });
    setSelectedExtras([]);
    onOpenChange(false);
  };

  const handleCancel = () => {
    setSelectedExtras([]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel="Konfigurator schließen"
        className="max-w-lg max-h-[90vh] flex flex-col p-0 gap-0 border-[rgba(200,169,81,0.25)] bg-background overflow-hidden"
        style={{ "--primary": GOLD, "--primary-foreground": "#1a1208", "--ring": GOLD } as CSSProperties}
      >
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-2xl font-bold text-primary">{title}</DialogTitle>
            <p className="text-primary font-black text-xl pt-1">{(basePrice / 100).toFixed(2)} €</p>
          </DialogHeader>

          <div className="space-y-2">
            <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Extras (optional)</h3>
            <div className="space-y-2">
              {extras.map(extra => (
                <label key={extra.name} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-primary/50 cursor-pointer transition-all">
                  <Checkbox
                    id={`extra-${extra.name}`}
                    checked={selectedExtras.includes(extra.name)}
                    onCheckedChange={() => toggleExtra(extra.name)}
                  />
                  <Label htmlFor={`extra-${extra.name}`} className="flex-1 cursor-pointer">
                    {extra.name}
                  </Label>
                  {extra.price > 0 && (
                    <span className="text-primary font-bold">+{(extra.price / 100).toFixed(2).replace(".", ",")}€</span>
                  )}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div
          className="flex-shrink-0 border-t border-[rgba(200,169,81,0.2)] bg-background/95 backdrop-blur-sm px-6 pt-4 flex items-center gap-3"
          style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
        >
          <Button variant="outline" onClick={handleCancel}>
            Abbrechen
          </Button>
          <Button className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground" onClick={handleComplete}>
            {(totalPrice / 100).toFixed(2)} € · In den Warenkorb
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
