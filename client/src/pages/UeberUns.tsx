import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';

// Owner liefert Bild + Text später separat nach ("kommt später dann ein Bild und
// ein hübscher Text") — bewusst kein Platzhalter-Fantasiebild, nur die Seite als
// eigene Route, damit der Footer-Link schon jetzt funktioniert.
export default function UeberUns() {
  return (
    <div className="min-h-screen" style={{ background: "#050505" }}>
      <div className="container max-w-2xl py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Link href="/">
            <a className="inline-flex items-center gap-2 text-sm mb-8 transition-colors" style={{ color: "rgba(255,255,255,0.4)" }}>
              <ArrowLeft className="w-4 h-4" />
              Zurück zur Speisekarte
            </a>
          </Link>

          <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "rgba(200,169,81,0.5)" }}>
            Über uns
          </p>
          <h1
            className="font-black mb-6"
            style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "clamp(2rem, 5vw, 3.2rem)", color: "#fff", letterSpacing: "0.03em" }}
          >
            Unsere Geschichte
          </h1>

          <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
            Bild und Text folgen in Kürze.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
