import { ExtrasOnlyConfigDialog } from "./ExtrasOnlyConfigDialog";

// Slice 1, Phase C: dünner, produktspezifischer Wrapper um die gemeinsame
// ExtrasOnlyConfigDialog-Engine (vorher: eigene, zu CalzoneConfigDialog.tsx
// byte-identische Implementierung inkl. eigenständig hardcodierter Preisliste).
interface PideConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pideName: string;
  basePrice: number;
  extras: { name: string; price: number }[];
  onComplete: (config: { extras: string[] }) => void;
}

export function PideConfigDialog({ open, onOpenChange, pideName, basePrice, extras, onComplete }: PideConfigDialogProps) {
  return (
    <ExtrasOnlyConfigDialog
      open={open}
      onOpenChange={onOpenChange}
      title={pideName}
      basePrice={basePrice}
      extras={extras}
      onComplete={onComplete}
    />
  );
}
