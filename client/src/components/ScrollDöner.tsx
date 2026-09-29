import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const GOLD = "#C8A951";

export default function ScrollDöner() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const label1Ref = useRef<HTMLDivElement>(null);
  const label2Ref = useRef<HTMLDivElement>(null);
  const label3Ref = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "+=200%",
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
        },
      });

      // Döner: subtle scale (starts fully visible, no opacity dip)
      tl.fromTo(
        imgRef.current,
        { scale: 0.95, rotate: -3, opacity: 1 },
        { scale: 1.12, rotate: 3, opacity: 1, ease: "none", duration: 1 }
      );

      // Labels fly in sequentially
      tl.fromTo(label1Ref.current, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35 }, 0.2);
      tl.fromTo(label2Ref.current, { x: 60, opacity: 0 },  { x: 0, opacity: 1, duration: 0.35 }, 0.42);
      tl.fromTo(label3Ref.current, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35 }, 0.62);
      tl.fromTo(taglineRef.current, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 }, 0.8);
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={sectionRef}
      data-atmosphere="food"
      className="relative overflow-hidden"
      style={{ height: "100vh", background: "#000" }}
    >
      {/* Ambient fire glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 55% 70% at 50% 50%, rgba(200,90,0,0.28) 0%, rgba(150,40,0,0.12) 50%, transparent 72%)",
        }}
      />

      {/* ── VIDEO / IMAGE SLOT ──
          Tomorrow: replace this div with:
          <video ref={imgRef} src="/videos/doner-spies.mp4" autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover" />
      */}
      <div
        ref={imgRef}
        className="absolute inset-0 flex items-center justify-center"
        style={{ willChange: "transform, opacity" }}
      >
        <div
          style={{
            width: "min(65vh, 80vw)",
            aspectRatio: "3 / 4",
            backgroundImage: "url(/images/doener-kebap-premium.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center top",
            maskImage:
              "radial-gradient(ellipse 82% 92% at 50% 50%, black 45%, transparent 100%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 82% 92% at 50% 50%, black 45%, transparent 100%)",
          }}
        />
      </div>

      {/* Edge darkening */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 18%, transparent 78%, rgba(0,0,0,0.85) 100%)",
        }}
      />

      {/* Label 1 — top left */}
      <div
        ref={label1Ref}
        className="absolute top-1/4 left-8 md:left-16"
        style={{ opacity: 0 }}
      >
        <p style={{ fontFamily: '"Inter",sans-serif', fontSize: "9px", letterSpacing: "0.5em", color: GOLD, textTransform: "uppercase", marginBottom: "6px" }}>
          01
        </p>
        <p style={{ fontFamily: '"Bebas Neue","Arial Black",sans-serif', fontSize: "clamp(1.6rem,2.8vw,2.8rem)", color: "#fff", lineHeight: 1, letterSpacing: "0.06em" }}>
          HANDGESCHNITTEN
        </p>
        <p style={{ fontFamily: '"Inter",sans-serif', fontSize: "11px", color: "rgba(255,255,255,0.38)", marginTop: "6px", letterSpacing: "0.12em" }}>
          Täglich vom Spieß
        </p>
      </div>

      {/* Label 2 — middle right */}
      <div
        ref={label2Ref}
        className="absolute right-8 md:right-16 text-right"
        style={{ top: "38%", opacity: 0 }}
      >
        <p style={{ fontFamily: '"Inter",sans-serif', fontSize: "9px", letterSpacing: "0.5em", color: GOLD, textTransform: "uppercase", marginBottom: "6px" }}>
          02
        </p>
        <p style={{ fontFamily: '"Bebas Neue","Arial Black",sans-serif', fontSize: "clamp(1.6rem,2.8vw,2.8rem)", color: "#fff", lineHeight: 1, letterSpacing: "0.06em" }}>
          FRISCHE ZUTATEN
        </p>
        <p style={{ fontFamily: '"Inter",sans-serif', fontSize: "11px", color: "rgba(255,255,255,0.38)", marginTop: "6px", letterSpacing: "0.12em" }}>
          Ohne Kompromisse
        </p>
      </div>

      {/* Label 3 — lower left */}
      <div
        ref={label3Ref}
        className="absolute bottom-1/4 left-8 md:left-16"
        style={{ opacity: 0 }}
      >
        <p style={{ fontFamily: '"Inter",sans-serif', fontSize: "9px", letterSpacing: "0.5em", color: GOLD, textTransform: "uppercase", marginBottom: "6px" }}>
          03
        </p>
        <p style={{ fontFamily: '"Bebas Neue","Arial Black",sans-serif', fontSize: "clamp(1.6rem,2.8vw,2.8rem)", color: "#fff", lineHeight: 1, letterSpacing: "0.06em" }}>
          SEIT 1994
        </p>
        <p style={{ fontFamily: '"Inter",sans-serif', fontSize: "11px", color: "rgba(255,255,255,0.38)", marginTop: "6px", letterSpacing: "0.12em" }}>
          Calw · Inselgasse 3
        </p>
      </div>

      {/* Central reveal tagline */}
      <p
        ref={taglineRef}
        className="absolute bottom-14 left-0 right-0 text-center"
        style={{
          fontFamily: '"Bebas Neue","Arial Black",sans-serif',
          fontSize: "clamp(2.2rem,4.5vw,5rem)",
          color: GOLD,
          letterSpacing: "0.12em",
          opacity: 0,
          textShadow: `0 0 60px rgba(200,169,81,0.5)`,
        }}
      >
        DAS IST DÖNER
      </p>

      {/* Gold bottom line */}
      <div
        className="absolute bottom-0 left-0 right-0"
        style={{
          height: "1px",
          background: "linear-gradient(90deg, transparent, rgba(200,169,81,0.35), transparent)",
        }}
      />
    </div>
  );
}
