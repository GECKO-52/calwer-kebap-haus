import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { FahrerShell } from '@/components/fahrer/FahrerShell';
import { Camera, AlertTriangle, Loader2 } from 'lucide-react';

/**
 * In-App QR-Scanner.
 * Öffnet die Kamera (Rückkamera bevorzugt), liest QR-Codes kontinuierlich.
 * Wenn ein Code mit "/scan/<id>" erkannt wird → navigiert zur Scan-Landing,
 * die wiederum Status setzt + zur Lieferung-Page redirecten.
 */
export default function FahrerScan() {
  const [, navigate] = useLocation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [status, setStatus] = useState<'starting' | 'scanning' | 'denied' | 'error'>('starting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    let cancelled = false;

    async function start() {
      try {
        // Rückkamera bevorzugen
        const constraints: MediaStreamConstraints = {
          video: { facingMode: { ideal: 'environment' } },
        };
        const controls = await reader.decodeFromConstraints(
          constraints,
          videoRef.current!,
          (result, _err, ctrl) => {
            if (cancelled || !result) return;
            const text = result.getText();
            const match = text.match(/\/scan\/(\d+)/);
            if (!match) return;
            const orderId = match[1];
            // Doppel-Erkennung verhindern
            ctrl.stop();
            navigate(`/scan/${orderId}`);
          },
        );
        controlsRef.current = controls;
        if (!cancelled) setStatus('scanning');
      } catch (e: unknown) {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.toLowerCase().includes('permission')) {
          setStatus('denied');
        } else {
          setStatus('error');
          setErrorMsg(msg);
        }
      }
    }

    start();

    return () => {
      cancelled = true;
      controlsRef.current?.stop();
    };
  }, [navigate]);

  return (
    <FahrerShell>
      <div className="relative">
        <div className="aspect-square w-full max-w-md mx-auto bg-black overflow-hidden rounded-2xl mt-4 relative">
          <video
            ref={videoRef}
            className="absolute inset-0 w-full h-full object-cover"
            playsInline
            muted
          />
          {/* Crosshair-Overlay */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-8 border-2 border-emerald-400/80 rounded-2xl shadow-[0_0_0_999px_rgba(0,0,0,0.45)]" />
          </div>
          {status === 'starting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
              <div className="text-sm text-white/70">Kamera wird gestartet…</div>
            </div>
          )}
          {status === 'denied' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center">
              <AlertTriangle className="w-10 h-10 text-amber-400" />
              <div className="text-lg font-semibold">Kamera-Zugriff verweigert</div>
              <div className="text-sm text-white/70">
                Bitte in den Browser-Einstellungen die Kamera für diese Seite freigeben.
              </div>
            </div>
          )}
          {status === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/85 p-6 text-center">
              <AlertTriangle className="w-10 h-10 text-red-400" />
              <div className="text-sm font-semibold">Scanner-Fehler</div>
              {errorMsg && <div className="text-xs text-white/60 break-words">{errorMsg}</div>}
            </div>
          )}
        </div>

        <div className="px-4 mt-4 text-center max-w-md mx-auto">
          <div className="inline-flex items-center gap-2 text-sm text-white/70">
            <Camera className="w-4 h-4 text-emerald-400" />
            QR-Code auf den Beleg richten
          </div>
          <div className="text-xs text-white/40 mt-1">
            Erkannter Code → Lieferung wird geöffnet, Status springt auf „Unterwegs".
          </div>
        </div>
      </div>
    </FahrerShell>
  );
}
