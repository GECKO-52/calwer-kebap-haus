import { useCart } from '@/contexts/CartContext';
import { useProducts } from '@/hooks/useMenu';
import { X, Plus, Minus, ShoppingBag, Trash2, RotateCcw, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'wouter';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { BUSINESS } from '@shared/business';
import { resolveReorderItem, type HistoricCartItem } from '@shared/configurator';
import { MagneticButton } from '@/components/MagneticButton';

const GOLD = "#C8A951";
const GOLD_DIM = "rgba(200,169,81,0.15)";

export default function CartSidebar() {
  const { items, addItem, removeItem, updateQuantity, getTotalPrice, isOpen, setIsOpen } = useCart();
  const [lastOrder, setLastOrder] = useState<HistoricCartItem[] | null>(null);
  const { data: products } = useProducts();

  useEffect(() => {
    try {
      const stored = localStorage.getItem('calwer_last_order');
      setLastOrder(stored ? JSON.parse(stored) : null);
    } catch {
      setLastOrder(null);
    }
  }, [isOpen]);

  // Phase F (Slice 1): "Nochmal bestellen" ist nur eine Referenz auf die historische
  // Bestellung — Variante/Extras werden gegen den AKTUELLEN Katalog validiert und der
  // Preis wird neu bestimmt. Kein blindes Wiederverwenden des historischen Preises,
  // keine stille Übernahme entfernter Produkte/Varianten/Extras.
  const handleReorder = () => {
    if (!lastOrder) return;
    if (!products) {
      toast.error('Speisekarte wird noch geladen — bitte kurz warten und erneut versuchen.');
      return;
    }

    let added = 0;
    let skipped = 0;
    let priceChanged = false;

    for (const historic of lastOrder) {
      const current = products.find(p => p.id === historic.id);
      const resolution = resolveReorderItem(historic, current);
      if (!resolution.ok || !resolution.item) {
        skipped++;
        continue;
      }
      addItem(resolution.item);
      added++;
      if (resolution.priceChanged) priceChanged = true;
    }

    if (added === 0) {
      toast.error('Die letzte Bestellung ist nicht mehr verfügbar.');
      return;
    }
    if (skipped > 0) {
      toast.error(`${skipped} Artikel aus der letzten Bestellung ${skipped === 1 ? 'ist' : 'sind'} nicht mehr verfügbar und wurde${skipped === 1 ? '' : 'n'} übersprungen.`);
    }
    if (priceChanged) {
      toast('Einige Preise haben sich seit der letzten Bestellung geändert — bitte Warenkorb prüfen.');
    } else {
      toast.success('Letzte Bestellung wurde in den Warenkorb gelegt!');
    }
  };

  const subtotal = getTotalPrice();
  const freeDeliveryThreshold = BUSINESS.FREE_DELIVERY_THRESHOLD_CENTS;
  const progressPct = Math.min((subtotal / freeDeliveryThreshold) * 100, 100);
  const remaining = Math.max(freeDeliveryThreshold - subtotal, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-40"
            style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }}
          />

          {/* Sidebar */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 h-full w-full sm:w-[440px] z-50 flex flex-col"
            style={{
              background: "rgba(8,8,8,0.97)",
              borderLeft: "1px solid rgba(200,169,81,0.2)",
              backdropFilter: "blur(24px)",
            }}
          >
            {/* Header */}
            <div className="px-6 py-5 flex items-center justify-between flex-shrink-0" style={{ borderBottom: "1px solid rgba(200,169,81,0.1)" }}>
              <div className="flex items-center gap-3">
                <ShoppingBag className="w-5 h-5" style={{ color: GOLD }} />
                <h2 style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "1.6rem", color: "#fff", letterSpacing: "0.08em", fontWeight: 400 }}>
                  Warenkorb
                </h2>
                {items.length > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-black" style={{ background: GOLD_DIM, border: "1px solid rgba(200,169,81,0.3)", color: GOLD }}>
                    {items.reduce((s, i) => s + i.quantity, 0)}
                  </span>
                )}
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 flex items-center justify-center"
                style={{ border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.5)", transition: "all 0.2s" }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = GOLD; (e.currentTarget as HTMLButtonElement).style.color = GOLD; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.1)"; (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.5)"; }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Free delivery progress bar */}
            {items.length > 0 && (
              <div className="px-6 py-3 flex-shrink-0" style={{ borderBottom: "1px solid rgba(200,169,81,0.06)" }}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[9px] tracking-[0.3em] uppercase" style={{ color: remaining === 0 ? GOLD : "rgba(255,255,255,0.35)" }}>
                    {remaining === 0 ? "✓ Kostenlose Lieferung" : `Noch ${(remaining / 100).toFixed(2)} € bis Gratis-Lieferung`}
                  </span>
                  <span className="text-[9px]" style={{ color: "rgba(200,169,81,0.4)" }}>{BUSINESS.FREE_DELIVERY_DISPLAY}</span>
                </div>
                <div className="h-px w-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                  <motion.div
                    className="h-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    style={{ background: remaining === 0 ? GOLD : `linear-gradient(to right, rgba(200,169,81,0.5), ${GOLD})` }}
                  />
                </div>
              </div>
            )}

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3" style={{ scrollbarWidth: "none" }}>
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center gap-5">
                  <div style={{ width: 64, height: 64, border: "1px solid rgba(200,169,81,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <ShoppingBag className="w-7 h-7" style={{ color: "rgba(200,169,81,0.3)" }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-1" style={{ color: "rgba(255,255,255,0.5)" }}>Warenkorb ist leer</p>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.2)" }}>Füge Gerichte hinzu</p>
                  </div>
                  {lastOrder && lastOrder.length > 0 && (
                    <button
                      onClick={handleReorder}
                      className="flex items-center gap-2 px-4 py-2 text-[10px] tracking-[0.2em] uppercase font-black"
                      style={{ border: "1px solid rgba(200,169,81,0.3)", color: GOLD, transition: "all 0.2s" }}
                      onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = GOLD_DIM}
                      onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = "transparent"}
                    >
                      <RotateCcw className="w-3 h-3" />
                      Nochmal bestellen
                    </button>
                  )}
                </div>
              ) : (
                <AnimatePresence>
                  {items.map((item) => (
                    <motion.div
                      key={`${item.id}-${item.variant || 'default'}-${(item.extras || []).join(',')}`}
                      layout
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 40, height: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0 }}
                      transition={{ duration: 0.3 }}
                      className="relative"
                      style={{
                        background: "rgba(255,255,255,0.025)",
                        border: "1px solid rgba(200,169,81,0.1)",
                        padding: "14px",
                      }}
                    >
                      <div className="flex gap-3">
                        {item.imageUrl && (
                          <div className="w-16 h-16 flex-shrink-0 overflow-hidden" style={{ border: "1px solid rgba(200,169,81,0.08)" }}>
                            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-medium truncate" style={{ color: "#fff", fontFamily: '"Bebas Neue", sans-serif', fontSize: "1rem", letterSpacing: "0.04em" }}>
                            {item.name}
                          </h3>
                          {item.variant && !item.variant.startsWith('ohne') && !item.variant.startsWith('mit') && (
                            <p className="text-[10px] mt-0.5" style={{ color: "rgba(200,169,81,0.5)" }}>{item.variant}</p>
                          )}
                          {item.extras && item.extras.length > 0 && (
                            <p className="text-[10px] mt-0.5" style={{ color: "rgba(255,255,255,0.3)" }}>{item.extras.slice(0, 2).join(' · ')}{item.extras.length > 2 ? ` +${item.extras.length - 2}` : ''}</p>
                          )}
                          <p className="text-sm font-bold mt-1" style={{ color: GOLD, fontFamily: '"Bebas Neue", sans-serif', fontSize: "1.05rem" }}>
                            {(item.price / 100).toFixed(2)} €
                          </p>
                        </div>
                      </div>

                      {/* Controls row */}
                      <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1, item.variant, item.extras)}
                            className="w-7 h-7 flex items-center justify-center"
                            style={{ border: "1px solid rgba(200,169,81,0.2)", color: "rgba(200,169,81,0.7)", transition: "all 0.15s" }}
                            onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.borderColor = GOLD}
                            onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(200,169,81,0.2)"}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold" style={{ color: "#fff" }}>{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1, item.variant, item.extras)}
                            className="w-7 h-7 flex items-center justify-center"
                            style={{ border: "1px solid rgba(200,169,81,0.2)", color: "rgba(200,169,81,0.7)", transition: "all 0.15s" }}
                            onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.borderColor = GOLD}
                            onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(200,169,81,0.2)"}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-black" style={{ color: GOLD, fontFamily: '"Bebas Neue", sans-serif', fontSize: "1.1rem" }}>
                            {((item.price * item.quantity) / 100).toFixed(2)} €
                          </span>
                          <button
                            onClick={() => removeItem(item.id, item.variant, item.extras)}
                            className="w-7 h-7 flex items-center justify-center"
                            style={{ color: "rgba(255,255,255,0.2)", transition: "color 0.2s" }}
                            onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,80,80,0.8)"}
                            onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.2)"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="px-6 py-5 flex-shrink-0" style={{ borderTop: "1px solid rgba(200,169,81,0.1)" }}>
                {/* Info row */}
                <div className="flex justify-between text-[10px] tracking-[0.15em] uppercase mb-3" style={{ color: "rgba(255,255,255,0.3)" }}>
                  <span>Liefergebühr</span>
                  <span style={{ color: remaining === 0 ? GOLD : "rgba(255,255,255,0.3)" }}>
                    {remaining === 0 ? "Gratis" : BUSINESS.DELIVERY_FEE_DISPLAY}
                  </span>
                </div>

                {/* Total */}
                <div className="flex justify-between items-baseline mb-5">
                  <span className="text-xs tracking-[0.3em] uppercase" style={{ color: "rgba(255,255,255,0.4)" }}>Gesamt</span>
                  <span style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "2rem", color: GOLD, letterSpacing: "0.04em" }}>
                    {(subtotal / 100).toFixed(2)} €
                  </span>
                </div>

                {/* Checkout CTA */}
                <Link href="/checkout">
                  <MagneticButton
                    className="w-full py-4 flex items-center justify-center gap-3 text-xs tracking-[0.3em] uppercase font-black overflow-hidden relative"
                    style={{ background: GOLD, color: "#000" }}
                    onClick={() => setIsOpen(false)}
                    delta={0.2}
                  >
                    <span className="relative z-10 flex items-center gap-3">
                      Zur Kasse
                      <ArrowRight className="w-4 h-4" />
                    </span>
                    {/* Gold shimmer sweep */}
                    <span
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: "linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.25) 50%, transparent 60%)",
                        backgroundSize: "200% 100%",
                        animation: "shimmer 2.4s infinite",
                      }}
                    />
                  </MagneticButton>
                </Link>

                <p className="text-[9px] text-center mt-3 tracking-[0.25em] uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>
                  Lieferung 30–45 Min · Mindestbestellwert {BUSINESS.MIN_ORDER_DISPLAY}
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
