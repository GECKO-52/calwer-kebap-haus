import { useEffect, useRef, useState } from "react";

const GOLD = "#C8A951";

// PA-0 Owner UX Direction #12: Custom Pointer nur bei pointer:fine UND hover:hover,
// niemals auf Touchgeräten, niemals bei Reduced Motion.
function isCursorEligible(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return (
    window.matchMedia("(pointer: fine)").matches &&
    window.matchMedia("(hover: hover)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export default function CinematicCursor() {
  const [eligible, setEligible] = useState(isCursorEligible);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0 });
  const ring = useRef({ x: 0, y: 0 });
  const isHovering = useRef(false);
  const rafRef = useRef<number>(0);

  // Reduced-Motion kann sich zur Laufzeit ändern (OS-Einstellung) — live re-check.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setEligible(isCursorEligible());
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!eligible) return;
    // Hide default cursor on desktop
    const style = document.createElement("style") as HTMLStyleElement;
    style.id = "cinematic-cursor-style";
    style.textContent = `
      @media (pointer: fine) {
        *, *::before, *::after { cursor: none !important; }
      }
    `;
    document.head.appendChild(style);

    const onMouseMove = (e: MouseEvent) => {
      pos.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseOver = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      isHovering.current = !!(
        el.closest("a, button, [role=button], input, select, textarea, label, [data-cursor-hover]")
      );
    };

    document.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseover", onMouseOver, { passive: true });

    const loop = () => {
      const dot = dotRef.current;
      const ringEl = ringRef.current;
      if (!dot || !ringEl) { rafRef.current = requestAnimationFrame(loop); return; }

      // Dot snaps instantly
      dot.style.transform = `translate(${pos.current.x - 4}px, ${pos.current.y - 4}px)`;

      // Ring lerps behind
      ring.current.x += (pos.current.x - ring.current.x) * 0.12;
      ring.current.y += (pos.current.y - ring.current.y) * 0.12;
      ringEl.style.transform = `translate(${ring.current.x - 20}px, ${ring.current.y - 20}px) scale(${isHovering.current ? 1.6 : 1})`;
      ringEl.style.borderColor = isHovering.current ? GOLD : "rgba(200,169,81,0.45)";
      ringEl.style.background = isHovering.current ? "rgba(200,169,81,0.07)" : "transparent";

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseover", onMouseOver);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      document.getElementById("cinematic-cursor-style")?.remove();
    };
  }, [eligible]);

  if (!eligible) return null;

  return (
    <>
      {/* Inner dot */}
      <div
        ref={dotRef}
        className="pointer-events-none fixed z-[9999]"
        style={{
          top: 0, left: 0,
          width: 8, height: 8,
          borderRadius: "50%",
          background: GOLD,
          willChange: "transform",
        }}
      />
      {/* Outer ring */}
      <div
        ref={ringRef}
        className="pointer-events-none fixed z-[9998]"
        style={{
          top: 0, left: 0,
          width: 40, height: 40,
          borderRadius: "50%",
          border: `1px solid rgba(200,169,81,0.45)`,
          willChange: "transform",
          transition: "border-color 0.2s, background 0.2s, transform 0.15s",
        }}
      />
    </>
  );
}
