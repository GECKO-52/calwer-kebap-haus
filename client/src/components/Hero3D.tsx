import { motion, useScroll, useTransform, useReducedMotion, useMotionValueEvent } from "framer-motion";
import { useRef, useEffect } from "react";

const GOLD = "#C8A951";
const GOLD_DIM = "rgba(200,169,81,0.5)";

export default function Hero3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const targetTimeRef = useRef(0);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const brightness = useTransform(scrollYProgress, [0, 0.3, 0.85, 1], [0.52, 0.72, 0.55, 0.08]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6, 0.82], [1, 1, 0]);
  const overlayOpacity = useTransform(brightness, (b) => 1 - b);
  const glowOpacity = useTransform(scrollYProgress, [0, 0.65], [1, 0]);

  // Scroll-driven cinematic bars — close on scroll back
  const barHeight = useTransform(scrollYProgress, [0, 0.07], ["50%", "0%"]);
  const introTextOpacity = useTransform(scrollYProgress, [0, 0.04], [1, 0]);

  // RAF lerp loop — smooth video currentTime seeking
  useEffect(() => {
    if (prefersReduced) return;
    let rafId: number;
    const loop = () => {
      const video = videoRef.current;
      if (video && video.readyState >= 2 && video.duration > 0) {
        const diff = targetTimeRef.current - video.currentTime;
        if (Math.abs(diff) > 0.008) {
          video.currentTime += diff * 0.07;
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReduced]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (prefersReduced) return;
    const video = videoRef.current;
    if (!video || !video.duration) return;
    // ease-out curve: video plays faster at start, slows as camera swings
    const eased = 1 - Math.pow(1 - latest, 1.6);
    targetTimeRef.current = eased * video.duration;
  });

  return (
    <div ref={containerRef} data-atmosphere="hero" style={{ height: "320vh", position: "relative" }}>
      <div className="sticky top-0 w-full overflow-hidden" style={{ height: "100svh", background: "#000" }}>

        {/* ── BG: scroll-driven entrance video ── */}
        <video
          ref={videoRef}
          src="/videos/hero-walkin.mp4"
          poster="/images/store-interior-new.jpg"
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={() => { if (videoRef.current) videoRef.current.currentTime = 0.001; }}
          className="absolute inset-0 w-full h-full"
          style={{ objectFit: "cover", objectPosition: "center center" }}
        />

        {/* Dark cinematic overlay */}
        <motion.div
          className="absolute inset-0"
          style={{ background: "rgba(0,0,0,1)", opacity: overlayOpacity }}
        />

        {/* Side vignettes */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: "linear-gradient(to right, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.18) 30%, rgba(0,0,0,0.0) 50%, rgba(0,0,0,0.18) 70%, rgba(0,0,0,0.88) 100%)",
        }} />
        <div className="absolute inset-0 pointer-events-none" style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.0) 16%)",
        }} />
        <div className="absolute inset-0 pointer-events-none" style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.0) 20%)",
        }} />

        {/* Warm amber glow from below */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse 55% 55% at 50% 110%, rgba(200,100,0,0.25) 0%, transparent 65%)",
            opacity: glowOpacity,
          }}
        />

        {/* Film grain */}
        <div className="absolute inset-0 pointer-events-none" style={{
          opacity: 0.025,
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "200px 200px", mixBlendMode: "screen",
        }} />

        {/* ── CINEMATIC BARS: scroll-driven gate — close when back at top ── */}
        {!prefersReduced && (
          <>
            {/* Title only visible when bars are closed (at top) */}
            <motion.div
              className="absolute inset-0 z-40 flex flex-col items-center justify-center pointer-events-none"
              style={{ opacity: introTextOpacity }}
            >
              <div style={{
                fontFamily: '"Bebas Neue", "Arial Black", sans-serif',
                fontSize: "clamp(1.6rem, 4.2vw, 3.8rem)",
                letterSpacing: "0.3em", textTransform: "uppercase",
                color: "rgba(200,169,81,0.95)", textAlign: "center", lineHeight: 1.2,
              }}>
                CALWER PIZZA<br />&amp; KEBAP HAUS
              </div>
            </motion.div>
            {/* Top bar — scroll-driven */}
            <motion.div
              className="absolute top-0 left-0 right-0 z-30 bg-black"
              style={{ height: barHeight }}
            />
            {/* Bottom bar — scroll-driven */}
            <motion.div
              className="absolute bottom-0 left-0 right-0 z-30 bg-black"
              style={{ height: barHeight }}
            />
          </>
        )}

        {/* ── CONTENT ── */}
        <motion.div className="absolute inset-0 z-10" style={{ opacity: contentOpacity }}>

          <motion.div
            className="absolute top-8 left-0 right-0 flex justify-center"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 2.0 }}
          >
            <div style={{
              display: "flex", alignItems: "center", gap: "12px",
              color: "rgba(255,255,255,0.3)",
              fontFamily: '"Inter", sans-serif', fontSize: "9px",
              letterSpacing: "0.5em", textTransform: "uppercase",
            }}>
              <span style={{ display: "block", width: "28px", height: "1px", background: GOLD_DIM }} />
              Inselgasse 3 · 75365 Calw
              <span style={{ display: "block", width: "28px", height: "1px", background: GOLD_DIM }} />
            </div>
          </motion.div>

          {/* LEFT — CALWER */}
          <motion.div
            className="absolute left-0 top-0 bottom-0 flex flex-col justify-center"
            style={{ paddingLeft: "clamp(20px, 5vw, 80px)" }}
            initial={{ opacity: 0, x: -32 }} animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.0, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.p
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 1.5 }}
              style={{
                fontFamily: '"Inter", sans-serif', fontSize: "9px",
                letterSpacing: "0.55em", textTransform: "uppercase",
                color: "rgba(255,255,255,0.28)", marginBottom: "16px",
              }}
            >CALW · GERMANY · 1994</motion.p>

            <div style={{ overflow: "hidden" }}>
              <motion.div
                initial={{ y: "105%" }} animate={{ y: "0%" }}
                transition={{ duration: 0.9, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  fontFamily: '"Bebas Neue", "Arial Black", sans-serif',
                  fontSize: "clamp(5rem, 11vw, 14rem)",
                  color: "#fff", lineHeight: 0.88, letterSpacing: "0.04em", whiteSpace: "nowrap",
                }}
              >CALWER</motion.div>
            </div>

            <motion.div
              initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
              transition={{ duration: 0.8, delay: 1.6, ease: [0.22, 1, 0.36, 1] }}
              style={{
                height: "1px", width: "clamp(60px, 8vw, 120px)",
                background: `linear-gradient(to right, ${GOLD_DIM}, transparent)`,
                margin: "18px 0", transformOrigin: "left",
              }}
            />

            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 1.9 }}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <a href="#menu" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: "12px" }}>
                <span style={{ display: "block", width: "32px", height: "1px", background: GOLD, flexShrink: 0 }} />
                <span style={{
                  fontFamily: '"Inter", sans-serif', fontSize: "11px",
                  letterSpacing: "0.3em", textTransform: "uppercase", fontWeight: 700, color: GOLD,
                }}>Jetzt bestellen</span>
              </a>
              <a href="tel:07051927587" style={{ textDecoration: "none" }}>
                <span style={{
                  fontFamily: '"Inter", sans-serif', fontSize: "10px",
                  letterSpacing: "0.2em", textTransform: "uppercase",
                  color: "rgba(255,255,255,0.22)",
                }}>📞 07051 927587</span>
              </a>
            </motion.div>
          </motion.div>

          {/* RIGHT — PIZZA & KEBAP HAUS */}
          <motion.div
            className="absolute right-0 top-0 bottom-0 flex flex-col justify-center items-end"
            style={{ paddingRight: "clamp(20px, 5vw, 80px)" }}
            initial={{ opacity: 0, x: 32 }} animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.0, delay: 1.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <div style={{ overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <motion.div
                initial={{ y: "105%" }} animate={{ y: "0%" }}
                transition={{ duration: 0.9, delay: 1.15, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  fontFamily: '"Bebas Neue", "Arial Black", sans-serif',
                  fontSize: "clamp(2rem, 4.2vw, 5.8rem)",
                  color: GOLD, lineHeight: 0.9, letterSpacing: "0.06em",
                  whiteSpace: "nowrap", opacity: 0.78,
                }}
              >PIZZA &amp;</motion.div>
              <motion.div
                initial={{ y: "105%" }} animate={{ y: "0%" }}
                transition={{ duration: 0.9, delay: 1.2, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  fontFamily: '"Bebas Neue", "Arial Black", sans-serif',
                  fontSize: "clamp(3.5rem, 7.8vw, 10rem)",
                  color: GOLD, lineHeight: 0.88, letterSpacing: "0.04em",
                  whiteSpace: "nowrap", textShadow: `0 0 80px rgba(200,169,81,0.35)`,
                }}
              >KEBAP HAUS</motion.div>
            </div>
          </motion.div>

          {/* Scroll cue */}
          <motion.div
            className="hidden md:flex absolute bottom-12 left-1/2 -translate-x-1/2 flex-col items-center gap-2"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 3.0 }}
          >
            <motion.div
              animate={{ y: [0, 9, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}
            >
              <div style={{ width: "1px", height: "40px", background: `linear-gradient(to bottom, ${GOLD_DIM}, transparent)` }} />
              <div style={{ width: "5px", height: "5px", borderRadius: "50%", background: "rgba(200,169,81,0.5)" }} />
            </motion.div>
            <span style={{
              fontFamily: '"Inter", sans-serif', fontSize: "8px",
              letterSpacing: "0.5em", textTransform: "uppercase",
              color: "rgba(200,169,81,0.4)",
            }}>SCROLL TO ENTER</span>
          </motion.div>

          {/* Mobile buttons */}
          <motion.div
            className="flex md:hidden absolute bottom-10 left-0 right-0 px-6 gap-3"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 2.0 }}
          >
            <a href="#menu" style={{
              flex: 1, padding: "14px", textAlign: "center", textDecoration: "none",
              border: `1px solid ${GOLD_DIM}`, background: "rgba(200,169,81,0.08)", backdropFilter: "blur(12px)",
            }}>
              <span style={{ fontFamily: '"Inter", sans-serif', fontSize: "11px", letterSpacing: "0.25em", textTransform: "uppercase", color: "#fff" }}>Bestellen</span>
            </a>
            <a href="tel:07051927587" style={{
              flex: 1, padding: "14px", textAlign: "center", textDecoration: "none",
              border: "1px solid rgba(255,255,255,0.1)", background: "rgba(0,0,0,0.3)", backdropFilter: "blur(12px)",
            }}>
              <span style={{ fontFamily: '"Inter", sans-serif', fontSize: "11px", letterSpacing: "0.25em", textTransform: "uppercase", color: "rgba(255,255,255,0.65)" }}>Anrufen</span>
            </a>
          </motion.div>
        </motion.div>

        <div className="absolute bottom-0 left-0 right-0 z-10" style={{
          height: "1px",
          background: "linear-gradient(90deg, transparent, rgba(200,169,81,0.3), transparent)",
        }} />
      </div>
    </div>
  );
}
