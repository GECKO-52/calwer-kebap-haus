import { useState, type CSSProperties } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';
import { ShoppingCart, Salad } from 'lucide-react';

interface SalatConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  salatName: string;
  onComplete: (config: { dressing: string }) => void;
}

const DRESSINGS = [
  { id: 'scharf', label: 'mit Dressing, scharf', description: 'Würziges scharfes Dressing' },
  { id: 'joghurt', label: 'mit Joghurt-Dressing', description: 'Cremiges Joghurt-Dressing' },
  { id: 'cocktail', label: 'mit Cocktail-Dressing', description: 'Klassisches Cocktail-Dressing' },
  { id: 'ohne', label: 'ohne Dressing', description: 'Salat pur ohne Dressing' },
];

export function SalatConfigDialog({ open, onOpenChange, salatName, onComplete }: SalatConfigDialogProps) {
  const [selectedDressing, setSelectedDressing] = useState<string>('');

  const handleComplete = () => {
    if (!selectedDressing) {
      return; // Dressing ist Pflichtfeld
    }

    const dressingLabel = DRESSINGS.find(d => d.id === selectedDressing)?.label || '';
    
    onComplete({
      dressing: dressingLabel,
    });

    // Reset
    setSelectedDressing('');
  };

  const handleCancel = () => {
    setSelectedDressing('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel="Konfigurator schließen"
        className="max-w-lg max-h-[90vh] flex flex-col p-0 gap-0 border-[rgba(200,169,81,0.25)] bg-background overflow-hidden"
        style={{ "--primary": "#C8A951", "--primary-foreground": "#1a1208", "--ring": "#C8A951" } as CSSProperties}
      >
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-primary flex items-center gap-2">
              <Salad className="w-6 h-6" />
              {salatName}
            </DialogTitle>
          </DialogHeader>

          {/* Info Box */}
          <div className="bg-accent/10 rounded-lg p-4 border border-primary/20">
            <p className="text-sm text-muted-foreground">
              <strong>Alle Salate werden zubereitet mit:</strong> Eisbergsalat, Tomaten, Gurken, Zwiebeln
            </p>
          </div>

          {/* Dressing Selection - PFLICHTFELD */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Dressing wählen</h3>
              <span className="text-red-400 text-xs font-semibold">(Pflichtfeld)</span>
            </div>

            <RadioGroup value={selectedDressing} onValueChange={setSelectedDressing}>
              <div className="grid gap-2">
                {DRESSINGS.map((dressing) => (
                  <div
                    key={dressing.id}
                    className={`flex items-center space-x-3 border rounded-xl p-3 cursor-pointer transition-all ${
                      selectedDressing === dressing.id
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => setSelectedDressing(dressing.id)}
                  >
                    <RadioGroupItem value={dressing.id} id={dressing.id} />
                    <Label
                      htmlFor={dressing.id}
                      className="flex-1 cursor-pointer"
                    >
                      <div className="font-semibold">{dressing.label}</div>
                      <div className="text-sm text-muted-foreground">{dressing.description}</div>
                    </Label>
                  </div>
                ))}
              </div>
            </RadioGroup>

            {!selectedDressing && (
              <p className="text-sm text-red-400 font-medium">
                Bitte wähle ein Dressing aus
              </p>
            )}
          </div>
        </div>

        <div
          className="flex-shrink-0 border-t border-[rgba(200,169,81,0.2)] bg-background/95 backdrop-blur-sm px-6 pt-4 flex gap-3"
          style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
        >
          <Button variant="outline" onClick={handleCancel} className="flex-1">
            Abbrechen
          </Button>
          <Button
            onClick={handleComplete}
            disabled={!selectedDressing}
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <ShoppingCart className="mr-2 h-4 w-4" />
            In den Warenkorb
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
