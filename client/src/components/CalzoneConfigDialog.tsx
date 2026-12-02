import { ExtrasOnlyConfigDialog } from "./ExtrasOnlyConfigDialog";

// Slice 1, Phase C: dünner, produktspezifischer Wrapper um die gemeinsame
// ExtrasOnlyConfigDialog-Engine (vorher: eigene, zu PideConfigDialog.tsx
// byte-identische Implementierung inkl. eigenständig hardcodierter Preisliste).
interface CalzoneConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  calzoneName: string;
  basePrice: number;
  extras: { name: string; price: number }[];
  onComplete: (config: { extras: string[] }) => void;
}

export function CalzoneConfigDialog({ open, onOpenChange, calzoneName, basePrice, extras, onComplete }: CalzoneConfigDialogProps) {
  return (
    <ExtrasOnlyConfigDialog
      open={open}
      onOpenChange={onOpenChange}
      title={calzoneName}
      basePrice={basePrice}
      extras={extras}
      onComplete={onComplete}
    />
  );
}
