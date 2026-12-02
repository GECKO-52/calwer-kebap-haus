import { motion, useScroll, useTransform, useInView } from "framer-motion";
import { useRef } from "react";
import { SplitReveal } from "@/components/SplitReveal";

/* ─── Marquee ────────────────────────────────────────────────────── */
function Marquee() {
  const items = ["DÖNER", "PIZZA", "FALAFEL", "PIDE", "CALZONE", "LAHMACUN", "HANDGEMACHT", "CALW"];
  const text = items.map(i => `${i}  ·  `).join("").repeat(4);
  return (
    <div className="overflow-hidden bg-[#1a1108] border-y border-orange-900/40 py-3 sm:py-4">
      <motion.div
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
        className="flex whitespace-nowrap"
        style={{ width: "max-content" }}
      >
        <span className="text-orange-400 text-xs sm:text-sm font-black tracking-[0.35em] uppercase pr-8">
          {text}
        </span>
        <span className="text-orange-400 text-xs sm:text-sm font-black tracking-[0.35em] uppercase pr-8">
          {text}
        </span>
      </motion.div>
    </div>
  );
}

/* ─── Cinematic Panel ────────────────────────────────────────────── */
// PA-0 Owner-Feedback #2: exportiert, damit SignatureShowcase.tsx diese bereits
// stabile, nicht-gepinnte 3-Bild-Logik wiederverwenden kann, statt HorizontalShowcase
// (GSAP-Pin, nachgewiesener Grid-Unterbrechungs-Bug) neu zu bauen oder zu patchen.
export function CinematicPanel({
  image,
  title,
  sub,
  from = "left",
  accent = "#16a34a",
}: {
  image: string;
  title: string;
  sub: string;
  from?: "left" | "right";
  accent?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-15%" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const clipReveal = useTransform(scrollYProgress, [0, 0.25], ["inset(100% 0 0 0)", "inset(0% 0 0 0)"]);

  return (
    <motion.div
      ref={ref}
      className="relative overflow-hidden"
      style={{
        height: "min(35vh, 280px)",
        clipPath: clipReveal,
      }}
    >
      {/* Image */}
      <div className="absolute inset-0">
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `url(${image})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
      </div>

      {/* Dark overlay */}
      <div className="absolute inset-0" style={{
        background: from === "left"
          ? "linear-gradient(to right, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.15) 100%)"
          : "linear-gradient(to left,  rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.15) 100%)",
      }} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/40" />

      {/* Text content */}
      <div
        className={`absolute inset-0 flex flex-col justify-center px-8 sm:px-16 md:px-24 ${from === "right" ? "items-end text-right" : "items-start text-left"}`}
      >
        {/* Accent line */}
        <motion.div
          initial={{ scaleX: 0 }}
          animate={inView ? { scaleX: 1 } : {}}
          transition={{ duration: 0.8, delay: 0.2 }}
          className={`h-px w-12 sm:w-20 mb-4 ${from === "right" ? "origin-right ml-auto" : "origin-left"}`}
          style={{ background: accent }}
        />

        {/* Title */}
        <div className="overflow-hidden mb-2">
          <motion.h2
            initial={{ y: "110%" }}
            animate={inView ? { y: "0%" } : {}}
            transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="font-black leading-none"
            style={{
              fontFamily: '"Bebas Neue", "Arial Black", sans-serif',
              fontSize: "clamp(2.5rem, 7vw, 5rem)",
              color: accent,
              textShadow: `0 0 60px ${accent}55, 0 8px 30px rgba(0,0,0,0.9)`,
              letterSpacing: "0.08em",
            }}
          >
            {title}
          </motion.h2>
        </div>

        {/* Sub */}
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.6 }}
          className="text-white/70 text-sm sm:text-base md:text-lg font-medium tracking-wide max-w-xs sm:max-w-sm"
          style={{ textShadow: "0 4px 12px rgba(0,0,0,0.9)" }}
        >
          {sub}
        </motion.p>

        {/* CTA arrow */}
        <motion.a
          href="#menu"
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ delay: 0.9 }}
          className="mt-5 flex items-center gap-2 text-white/50 hover:text-white transition-colors text-xs tracking-[0.3em] uppercase"
        >
          <span>Bestellen</span>
          <span>→</span>
        </motion.a>
      </div>
    </motion.div>
  );
}

/* ─── Statement Section ──────────────────────────────────────────── */
function StatementSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20%" });

  return (
    <div ref={ref} data-atmosphere="statement" className="relative bg-black py-16 sm:py-24 overflow-hidden">
      {/* Background texture */}
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: "radial-gradient(circle, #d97706 1px, transparent 1px)",
        backgroundSize: "32px 32px",
      }} />

      <div className="max-w-5xl mx-auto px-6 text-center">
        {/* Small label */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.6 }}
          className="text-[10px] sm:text-xs tracking-[0.5em] uppercase font-semibold mb-6"
          style={{ color: "rgba(200,169,81,0.7)" }}
        >
          Calw · Seit Jahren dein Kebap Haus
        </motion.p>

        {/* Big statement */}
        <div className="mb-6">
          <SplitReveal
            as="h2"
            type="words"
            kinetic
            className="font-black text-white leading-[0.9]"
            style={{
              fontFamily: '"Montserrat", "Arial Black", sans-serif',
              fontSize: "clamp(2.8rem, 9vw, 7rem)",
              letterSpacing: "-0.01em",
            }}
            start="top 80%"
          >
            Nicht Fast Food. Echtes Essen.
          </SplitReveal>
        </div>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="text-white/50 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed"
        >
          Frisch zubereitet. Täglich. Für jede Bestellung.
        </motion.p>

        {/* 3 Stats */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.7 }}
          className="mt-10 sm:mt-14 grid grid-cols-3 gap-4 sm:gap-8 max-w-xl mx-auto"
        >
          {[
            { n: "120+", label: "Gerichte" },
            { n: "11", label: "Kategorien" },
            { n: "2,50€", label: "Liefergebühr" },
          ].map(({ n, label }) => (
            <div key={label} className="text-center">
              <div className="font-black text-2xl sm:text-4xl" style={{ fontFamily: '"Bebas Neue", sans-serif', color: "#C8A951" }}>
                {n}
              </div>
              <div className="text-white/40 text-[10px] sm:text-xs tracking-[0.25em] uppercase mt-1">{label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}

/* ─── Section Header (before menu) ──────────────────────────────── */
function MenuIntro() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  return (
    <div ref={ref} id="menu" className="bg-background pt-10 sm:pt-16 pb-2 px-4 text-center">
      <motion.p
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 1 } : {}}
        transition={{ duration: 0.6 }}
        className="text-muted-foreground text-[10px] tracking-[0.45em] uppercase mb-2"
      >
        Direkt bestellen
      </motion.p>
      <SplitReveal
        as="h2"
        type="words"
        className="text-2xl sm:text-4xl font-black text-foreground tracking-tight"
        start="top 90%"
      >
        Unsere Speisekarte
      </SplitReveal>
    </div>
  );
}

/* ─── Export ─────────────────────────────────────────────────────── */
export function CinematicSections() {
  return (
    <>
      <Marquee />

      <CinematicPanel
        image="/images/jumbo-doener.jpg"
        title="DÖNER"
        sub="Zart, saftig, handgeschnitten. Unser Herzstück."
        from="left"
        accent="#C8A951"
      />

      <CinematicPanel
        image="/images/pizza-margherita-real.jpg"
        title="PIZZA"
        sub="Knuspriger Boden, frische Zutaten. Bis zu 60×40 cm."
        from="right"
        accent="#C8A951"
      />

      <CinematicPanel
        image="/images/lahmacun-premium.jpg"
        title="LAHMACUN"
        sub="Dünn. Würzig. Direkt vom Blech."
        from="left"
        accent="#C8A951"
      />

      <StatementSection />
      <MenuIntro />
    </>
  );
}
