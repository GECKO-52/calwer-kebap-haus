import { useEffect, useRef, useState } from 'react';
import { DriverGate } from '@/components/fahrer/DriverGate';
import { useLocation } from 'wouter';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { FahrerShell } from '@/components/fahrer/FahrerShell';
import { Camera, AlertTriangle, Loader2, Lock, ExternalLink } from 'lucide-react';

/** Public-HTTPS-Fallback für Camera (Browser braucht secure context). */
const HTTPS_TUNNEL_URL = 'https://swab-shakily-default.ngrok-free.dev';

/**
 * In-App QR-Scanner.
 * Öffnet die Kamera (Rückkamera bevorzugt), liest QR-Codes kontinuierlich.
 * Wenn ein Code mit "/scan/<scanToken>" erkannt wird → navigiert zur Scan-Landing,
 * die den Token nur auflöst und zur Lieferung-Page redirected (kein automatischer
 * Statuswechsel mehr, siehe ScanRedirect.tsx). scanToken ist ein 32-stelliger
 * Hex-String (16 Byte Zufall), keine Order-ID (P0-1, 2026-11-10).
 */
function FahrerScanInner() {
  const [, navigate] = useLocation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [status, setStatus] = useState<'insecure' | 'starting' | 'scanning' | 'denied' | 'error'>(
    typeof window !== 'undefined' && !window.isSecureContext ? 'insecure' : 'starting',
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // Browser blockiert getUserMedia ausserhalb von HTTPS / localhost
    if (status === 'insecure') return;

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
            const match = text.match(/\/scan\/([a-f0-9]{32})/);
            if (!match) return;
            const scanToken = match[1];
            // Doppel-Erkennung verhindern
            ctrl.stop();
            navigate(`/scan/${scanToken}`);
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
  }, [navigate, status]);

  // Insecure-Context: Banner mit One-Tap-Switch zur HTTPS-URL
  if (status === 'insecure') {
    const httpsUrl = `${HTTPS_TUNNEL_URL}/fahrer/scan`;
    return (
      <FahrerShell>
        <div className="px-4 py-6 max-w-md mx-auto space-y-4">
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/40 p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-300">
              <Lock className="w-5 h-5" />
              <span className="font-semibold">Kamera braucht sichere Verbindung</span>
            </div>
            <p className="text-sm text-white/80">
              Die Browser-Kamera funktioniert nur über HTTPS. Du bist gerade über
              <code className="mx-1 px-1 py-0.5 rounded bg-black/40 text-xs">http://</code>
              auf der lokalen IP — das blockiert der Browser.
            </p>
            <p className="text-sm text-white/80">
              Wechsle auf den sicheren Tunnel — selbe App, gleiche Daten:
            </p>
            <a
              href={httpsUrl}
              className="flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white font-semibold shadow-lg"
            >
              <ExternalLink className="w-5 h-5" />
              Auf HTTPS wechseln
            </a>
            <details className="text-xs text-white/50">
              <summary className="cursor-pointer">Warum sehe ich das?</summary>
              <p className="mt-2">
                Browser (Safari/Chrome) erlauben Kamera nur in „secure context" —
                also <code>https://…</code> oder <code>localhost</code>. Eine LAN-IP
                wie <code>192.168.x.x</code> via HTTP gilt nicht als sicher.
              </p>
            </details>
          </div>
        </div>
      </FahrerShell>
    );
  }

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
            Erkannter Code → Lieferung wird geöffnet. Status springt erst nach „Fahrt starten" auf „Unterwegs".
          </div>
        </div>
      </div>
    </FahrerShell>
  );
}

export default function FahrerScan() {
  return (
    <DriverGate>
      <FahrerScanInner />
    </DriverGate>
  );
}
