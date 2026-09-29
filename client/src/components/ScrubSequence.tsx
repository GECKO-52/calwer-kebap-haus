import { useEffect, useRef, useCallback } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotionPreference } from "@/contexts/MotionPreferenceContext";

gsap.registerPlugin(ScrollTrigger);

const DESKTOP_FRAMES = 150;
const MOBILE_FRAMES = 75;
const DESKTOP_PATH = "/sequences/spiess/desktop/frame-";
const MOBILE_PATH = "/sequences/spiess/mobile/frame-";
const PRELOAD_STRIDE = 8;

function isSlowNetwork(): boolean {
  const nav = navigator as { connection?: { saveData?: boolean; effectiveType?: string } };
  if (nav.connection) {
    if (nav.connection.saveData) return true;
    const t = nav.connection.effectiveType;
    if (t === "2g" || t === "3g") return true;
  }
  return false;
}

function isMobile(): boolean {
  return window.innerWidth < 768;
}

function getSequenceConfig() {
  const slow = isSlowNetwork();
  const mobile = isMobile();
  if (slow || mobile) {
    return { count: MOBILE_FRAMES, path: MOBILE_PATH };
  }
  return { count: DESKTOP_FRAMES, path: DESKTOP_PATH };
}

function padFrame(n: number): string {
  return String(n).padStart(3, "0");
}

export default function ScrubSequence() {
  const { reducedMotion } = useMotionPreference();
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framesRef = useRef<(ImageBitmap | null)[]>([]);
  const currentFrameRef = useRef(-1);
  const configRef = useRef(getSequenceConfig());
  const loadedCountRef = useRef(0);

  const drawFrame = useCallback((idx: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const frames = framesRef.current;
    let frame = frames[idx] ?? null;

    if (!frame) {
      for (let d = 1; d < frames.length; d++) {
        if (frames[idx - d]) { frame = frames[idx - d]; break; }
        if (frames[idx + d]) { frame = frames[idx + d]; break; }
      }
    }

    if (frame) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.max(canvas.width / frame.width, canvas.height / frame.height);
      const w = frame.width * scale;
      const h = frame.height * scale;
      const x = (canvas.width - w) / 2;
      const y = (canvas.height - h) / 2;
      ctx.drawImage(frame, x, y, w, h);
    }
  }, []);

  const sizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const sticky = stickyRef.current;
    if (!canvas || !sticky) return;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const rect = sticky.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    if (currentFrameRef.current >= 0) drawFrame(currentFrameRef.current);
  }, [drawFrame]);

  useEffect(() => {
    if (reducedMotion) return;

    const config = configRef.current;
    const totalFrames = config.count;
    framesRef.current = new Array(totalFrames).fill(null);

    sizeCanvas();
    const onResize = () => sizeCanvas();
    window.addEventListener("resize", onResize);

    async function loadFrame(idx: number): Promise<void> {
      const url = `${config.path}${padFrame(idx + 1)}.webp`;
      try {
        const resp = await fetch(url);
        if (!resp.ok) return;
        const blob = await resp.blob();
        const bmp = await createImageBitmap(blob);
        framesRef.current[idx] = bmp;
        loadedCountRef.current++;
        if (currentFrameRef.current === idx || (currentFrameRef.current < 0 && idx === 0)) {
          drawFrame(idx);
        }
      } catch { /* skip failed frame */ }
    }

    async function startPreload() {
      const indices: number[] = [];
      for (let i = 0; i < totalFrames; i += PRELOAD_STRIDE) indices.push(i);
      await Promise.all(indices.map(loadFrame));

      const remaining: number[] = [];
      for (let i = 0; i < totalFrames; i++) {
        if (!framesRef.current[i]) remaining.push(i);
      }
      await Promise.all(remaining.map(loadFrame));

      if (currentFrameRef.current >= 0) drawFrame(currentFrameRef.current);
    }

    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(() => startPreload());
    } else {
      setTimeout(startPreload, 1000);
    }

    const st = ScrollTrigger.create({
      trigger: containerRef.current!,
      start: "top top",
      end: "bottom bottom",
      pin: stickyRef.current!,
      scrub: true,
      onUpdate: (self) => {
        const idx = Math.round(self.progress * (totalFrames - 1));
        if (idx !== currentFrameRef.current) {
          currentFrameRef.current = idx;
          drawFrame(idx);
        }
      },
    });

    return () => {
      window.removeEventListener("resize", onResize);
      st.kill();
      framesRef.current.forEach((f) => f?.close());
      framesRef.current = [];
    };
  }, [reducedMotion, drawFrame, sizeCanvas]);

  if (reducedMotion) {
    const config = getSequenceConfig();
    return (
      <div className="bg-black py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-6">
          <img
            src={`${config.path}001.webp`}
            alt="Vom Spieß zum Teller"
            className="w-full h-auto rounded"
            loading="lazy"
          />
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} style={{ height: "300vh", position: "relative" }}>
      <div
        ref={stickyRef}
        className="w-full overflow-hidden"
        style={{ height: "100vh", background: "#000", position: "relative" }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0"
          style={{ display: "block" }}
        />

        {/* Vignette overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 70% 60% at 50% 50%, transparent 40%, rgba(0,0,0,0.8) 100%)",
          }}
        />

        {/* Edge darkening */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, transparent 15%, transparent 85%, rgba(0,0,0,0.6) 100%)",
          }}
        />
      </div>
    </div>
  );
}
