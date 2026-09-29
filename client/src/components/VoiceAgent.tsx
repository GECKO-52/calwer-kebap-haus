import { useConversation } from "@elevenlabs/react";
import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, PhoneOff, X, Phone, Volume2, Loader2, AlertCircle, ShoppingCart } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/useMobile";

const AGENT_ID = import.meta.env.VITE_ELEVENLABS_AGENT_ID;

interface MenuProduct {
  id: number;
  name: string;
  basePrice: number;
  imageUrl: string | null;
  hasVariants: boolean;
  variants: { label: string; price: number }[] | null;
  slug: string;
}

export default function VoiceAgent() {
  const [isOpen, setIsOpen] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [products, setProducts] = useState<MenuProduct[]>([]);
  const [cartAdded, setCartAdded] = useState(0);
  const autoStartAttempted = useRef(false);

  const { addItem, setIsOpen: openCart } = useCart();
  const isMobile = useIsMobile();

  // Load menu products for client tools
  useEffect(() => {
    async function loadProducts() {
      try {
        let loaded = false;
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase
            .from("products")
            .select("id, name, basePrice, imageUrl, hasVariants, variants, slug")
            .eq("isAvailable", true)
            .order("sortOrder");
          if (!error && data && data.length > 0) {
            setProducts(data.map(p => ({
              ...p,
              basePrice: p.basePrice ?? (p as any).price ?? 0,
              variants: p.variants
                ? (typeof p.variants === "string" ? JSON.parse(p.variants) : p.variants).map((v: { name?: string; label?: string; price: number }) => ({ label: v.name ?? v.label ?? "", price: v.price }))
                : null,
            })));
            loaded = true;
          }
        }
        if (!loaded) {
          const res = await fetch("/api/products");
          if (res.ok) setProducts(await res.json());
        }
      } catch (e) {
        console.warn("[VoiceAgent] Produkte konnten nicht geladen werden:", e);
        try { const res = await fetch("/api/products"); if (res.ok) setProducts(await res.json()); } catch {}
      }
    }
    loadProducts();
  }, []);

  // Auto-open panel on page load (only on desktop)
  useEffect(() => {
    if (isMobile) return;
    const timer = setTimeout(() => setIsOpen(true), 800);
    return () => clearTimeout(timer);
  }, [isMobile]);

  const conversation = useConversation({
    onConnect: () => {
      console.log("[VoiceAgent] Verbunden");
      setMicError(null);
    },
    onDisconnect: (reason?: unknown) => {
      console.log("[VoiceAgent] Getrennt:", reason ?? "kein Grund");
    },
    onError: (event?: unknown) => {
      const e = event as { error_type?: string; message?: string } | undefined;
      console.error("[VoiceAgent] Fehler:", e?.error_type ?? "unknown", e?.message ?? "");
    },
    clientTools: {
      get_menu: async () => {
        return JSON.stringify(
          products.map(p => ({
            id: p.id,
            name: p.name,
            priceEuro: (p.basePrice / 100).toFixed(2),
            variants: p.variants?.map(v => ({ name: v.label, priceEuro: (v.price / 100).toFixed(2) })) ?? null,
          }))
        );
      },

      add_to_cart: async (params: {
        productId: number;
        productName: string;
        quantity?: number;
        variant?: string;
        extras?: string[];
      }) => {
        const product = products.find(p => p.id === params.productId);
        if (!product) {
          return `Artikel "${params.productName}" nicht gefunden.`;
        }

        let price = product.basePrice;
        if (params.variant && product.variants) {
          const variantData = product.variants.find(
            v => v.label.toLowerCase() === params.variant?.toLowerCase()
          );
          if (variantData) price = variantData.price;
        }

        const qty = params.quantity ?? 1;
        for (let i = 0; i < qty; i++) {
          addItem({
            id: product.id,
            name: product.name,
            price,
            imageUrl: product.imageUrl,
            variant: params.variant ?? undefined,
            extras: params.extras ?? undefined,
          });
        }

        setCartAdded(prev => prev + qty);
        openCart(true);

        toast.success(
          `🎤 ${qty}× ${product.name}${params.variant ? ` (${params.variant})` : ""} zum Warenkorb hinzugefügt`,
          { duration: 3000 }
        );

        return `${qty}× ${product.name} wurde erfolgreich zum Warenkorb hinzugefügt. Preis: ${(price * qty / 100).toFixed(2)} €.`;
      },

      open_cart: async () => {
        openCart(true);
        return "Warenkorb geöffnet.";
      },

      clear_cart: async () => {
        openCart(false);
        return "Verstanden.";
      },
    },
  });

  const isConnected = conversation.status === "connected";
  const isConnecting = conversation.status === "connecting";
  const isSpeaking = conversation.isSpeaking;

  const handleStart = useCallback(async () => {
    setMicError(null);
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      await conversation.startSession({
        agentId: AGENT_ID as string,
        connectionType: "webrtc",
      });
    } catch (err) {
      console.error("[VoiceAgent] Mikrofon-Fehler:", err);
      const isDenied =
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
      setMicError(
        isDenied
          ? "Mikrofonzugriff verweigert. Bitte in den Browser-Einstellungen erlauben."
          : "Verbindung fehlgeschlagen. Bitte erneut tippen."
      );
    }
  }, [conversation]);

  // Auto-start: try silently once panel is open (works if mic already permitted)
  useEffect(() => {
    if (!isOpen || autoStartAttempted.current || !AGENT_ID || AGENT_ID === "DEIN_AGENT_ID_HIER") return;
    autoStartAttempted.current = true;
    const timer = setTimeout(() => {
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((result) => {
          if (result.state === "granted") {
            handleStart();
          }
        })
        .catch(() => {
          // permissions API not available – wait for user tap
        });
    }, 400);
    return () => clearTimeout(timer);
  }, [isOpen, handleStart]);

  const handleStop = useCallback(async () => {
    await conversation.endSession();
  }, [conversation]);

  const handleClose = useCallback(async () => {
    if (isConnected) await conversation.endSession();
    setIsOpen(false);
  }, [isConnected, conversation]);

  if (!AGENT_ID || AGENT_ID === "DEIN_AGENT_ID_HIER") return null;

  return (
    <>
      {/* Floating Trigger Button (shown only when panel is closed) */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => { autoStartAttempted.current = false; setIsOpen(true); }}
            className="fixed bottom-6 right-4 sm:right-6 z-50 flex flex-col items-center gap-1.5"
            aria-label="Sprachassistent öffnen"
          >
            <div
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-2xl relative"
              style={{
                background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
                boxShadow: "0 0 30px rgba(22,163,74,0.5), 0 8px 32px rgba(0,0,0,0.4)",
              }}
            >
              <Mic className="w-7 h-7 text-white" />
              <span className="absolute inset-0 rounded-full animate-ping bg-green-400/30" />
            </div>
            <span className="text-white/70 text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(8px)" }}>
              Usta
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Voice Agent Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 80, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 80, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-80 z-50 rounded-3xl overflow-hidden shadow-2xl"
            style={{
              background: "linear-gradient(135deg, rgba(15,15,20,0.97) 0%, rgba(20,28,20,0.98) 100%)",
              border: "1px solid rgba(22,163,74,0.3)",
              boxShadow: "0 0 40px rgba(22,163,74,0.2), 0 24px 64px rgba(0,0,0,0.6)",
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(22,163,74,0.2)", border: "1px solid rgba(22,163,74,0.3)" }}
                >
                  <Mic className="w-4 h-4 text-green-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Usta – Sprachbestellung</p>
                  <p className="text-xs text-green-400/80">Calwer Kebaphaus</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {cartAdded > 0 && (
                  <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-green-500/20 border border-green-500/30">
                    <ShoppingCart className="w-3 h-3 text-green-400" />
                    <span className="text-green-400 text-xs font-bold">{cartAdded}</span>
                  </div>
                )}
                <button
                  onClick={handleClose}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 sm:p-6 flex flex-col items-center gap-4 sm:gap-6">
              {/* Status Display */}
              <div className="text-center">
                {!isConnected && !isConnecting && !micError && (
                  <div>
                    <p className="text-white/60 text-sm leading-relaxed mb-1">
                      Drück Start und sprich direkt mit Usta.
                    </p>
                    <p className="text-green-400/70 text-xs">
                      z.B. „Einen Jumbo Döner mit Joghurtsauce"
                    </p>
                  </div>
                )}
                {micError && (
                  <div className="flex items-start gap-2 text-red-400 text-xs">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{micError}</span>
                  </div>
                )}
                {isConnecting && (
                  <p className="text-yellow-400/80 text-sm">Verbinde mit Usta...</p>
                )}
                {isConnected && !isSpeaking && (
                  <div className="text-center">
                    <p className="text-green-400 text-sm font-medium">🎤 Sprich jetzt!</p>
                    <p className="text-white/30 text-xs mt-1">Tippe den Knopf zum Auflegen</p>
                  </div>
                )}
                {isConnected && isSpeaking && (
                  <div className="text-center">
                    <p className="text-blue-400 text-sm font-medium">🔊 Usta spricht...</p>
                    <p className="text-white/30 text-xs mt-1">Einfach drüberreden zum Unterbrechen</p>
                  </div>
                )}
              </div>

              {/* Main Button */}
              <div className="relative">
                {isConnected && (
                  <>
                    <span
                      className="absolute inset-0 rounded-full animate-ping"
                      style={{
                        background: isSpeaking ? "rgba(96,165,250,0.2)" : "rgba(220,38,38,0.2)",
                      }}
                    />
                    <span
                      className="absolute -inset-3 rounded-full animate-ping"
                      style={{
                        animationDelay: "0.3s",
                        background: isSpeaking ? "rgba(96,165,250,0.1)" : "rgba(220,38,38,0.1)",
                      }}
                    />
                  </>
                )}

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={isConnected ? handleStop : handleStart}
                  disabled={isConnecting}
                  className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: isConnected
                      ? isSpeaking
                        ? "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)"
                        : "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)"
                      : "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
                    boxShadow: isConnected
                      ? isSpeaking
                        ? "0 0 30px rgba(37,99,235,0.5)"
                        : "0 0 30px rgba(220,38,38,0.5)"
                      : "0 8px 32px rgba(0,0,0,0.4)",
                  }}
                >
                  {isConnecting ? (
                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                  ) : isConnected ? (
                    isSpeaking ? (
                      <Volume2 className="w-8 h-8 text-white" />
                    ) : (
                      <PhoneOff className="w-8 h-8 text-white" />
                    )
                  ) : (
                    <Mic className="w-8 h-8 text-white" />
                  )}
                </motion.button>
              </div>

              {/* Status Badge */}
              <div
                className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium"
                style={{
                  background: isConnected ? "rgba(22,163,74,0.15)" : "rgba(255,255,255,0.05)",
                  border: isConnected ? "1px solid rgba(22,163,74,0.3)" : "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    background: isConnected ? "#16a34a" : isConnecting ? "#ca8a04" : "#6b7280",
                    boxShadow: isConnected ? "0 0 6px #16a34a" : "none",
                  }}
                />
                <span
                  style={{
                    color: isConnected ? "#4ade80" : isConnecting ? "#fbbf24" : "rgba(255,255,255,0.4)",
                  }}
                >
                  {isConnected ? "Verbunden" : isConnecting ? "Verbinde..." : "Nicht verbunden"}
                </span>
              </div>

              {/* ElevenLabs Branding */}
              <p className="text-white/20 text-xs flex items-center gap-1">
                <Phone className="w-3 h-3" />
                Powered by ElevenLabs
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
