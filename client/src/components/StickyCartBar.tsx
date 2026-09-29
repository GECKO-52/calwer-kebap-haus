import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, ArrowRight } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { Link } from "wouter";

export default function StickyCartBar() {
  const { items, getTotalPrice, setIsOpen } = useCart();
  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  const totalPrice = getTotalPrice();

  return (
    <AnimatePresence>
      {totalItems > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", damping: 26, stiffness: 280 }}
          className="fixed bottom-0 left-0 right-0 z-[9980] flex md:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <div
            className="w-full flex items-center justify-between px-4 py-3"
            style={{
              background: "rgba(8,8,8,0.96)",
              borderTop: "1px solid rgba(200,169,81,0.25)",
              backdropFilter: "blur(20px)",
            }}
          >
            {/* Left: count + price */}
            <button
              onClick={() => setIsOpen(true)}
              className="flex items-center gap-3"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5" style={{ color: "#C8A951" }} />
                <span
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 flex items-center justify-center text-[9px] font-black"
                  style={{ background: "#C8A951", color: "#000" }}
                >
                  {totalItems}
                </span>
              </div>
              <div>
                <p className="text-[9px] tracking-[0.25em] uppercase" style={{ color: "rgba(200,169,81,0.5)" }}>
                  {totalItems} {totalItems === 1 ? "Artikel" : "Artikel"}
                </p>
                <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: "1.1rem", color: "#C8A951", letterSpacing: "0.04em", lineHeight: 1 }}>
                  {(totalPrice / 100).toFixed(2)} €
                </p>
              </div>
            </button>

            {/* Right: Checkout CTA */}
            <Link href="/checkout">
              <button
                className="flex items-center gap-2 px-5 py-2.5 text-xs tracking-[0.25em] uppercase font-black"
                style={{ background: "#C8A951", color: "#000" }}
              >
                Bestellen
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
