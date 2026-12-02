import { useState, useRef, useEffect, useCallback } from 'react';
import { useConversation } from '@elevenlabs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ChefHat, Send, X, Mic, PhoneOff, Volume2,
  Loader2, AlertCircle, ShoppingCart,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSendMessage } from '@/hooks/useChat';
import { Streamdown } from 'streamdown';
import { useCart } from '@/contexts/CartContext';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { onUstaOpen } from '@/lib/ustaOpen';
import { toast } from 'sonner';

const AGENT_ID = import.meta.env.VITE_ELEVENLABS_AGENT_ID;

type Mode = 'chat' | 'voice';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface MenuProduct {
  id: number;
  name: string;
  basePrice: number;
  imageUrl: string | null;
  hasVariants: boolean;
  variants: { label: string; price: number }[] | null;
  slug: string;
}

// PA-0 Owner UX Direction #3: Usta als digitaler Kellner — die drei vom Owner
// vorgegebenen Einstiege in den Bestell-Dialog. "Überspringen" wird separat,
// optisch dezenter gerendert (siehe showQuickReplies-Block) und schickt keine
// Nachricht, sondern blendet den Einstieg nur aus — der Kunde wird nie zur
// KI-Interaktion gezwungen.
const QUICK_REPLIES = [
  'Ich weiß schon, was ich möchte',
  'Empfiehl mir etwas',
  'Ich habe besondere Wünsche',
];

export default function UnifiedAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('chat');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Hoş geldiniz – herzlich willkommen bei Calwer Kebap. Ich bin Usta. Ich helfe dir gerne bei deiner Bestellung.',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(true);
  const [products, setProducts] = useState<MenuProduct[]>([]);
  const [cartAdded, setCartAdded] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [showAiDisclosure, setShowAiDisclosure] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // EU AI Act Art. 50: "Sie sprechen mit einer KI"-Hinweis vor erstem Voice-Start
  const AI_CONSENT_KEY = 'usta-ai-act-disclosure-v1';
  const hasAiConsent = () => {
    try { return localStorage.getItem(AI_CONSENT_KEY) === 'true'; } catch { return false; }
  };
  const grantAiConsent = () => {
    try { localStorage.setItem(AI_CONSENT_KEY, 'true'); } catch { /* ignore */ }
  };

  const chatMutation = useSendMessage();
  const {
    addItem,
    setIsOpen: openCart,
    removeItem,
    updateQuantity,
    clearCart,
    items: cartItems,
    getTotalPrice,
    getTotalItems,
  } = useCart();

  useEffect(() => {
    async function loadProducts() {
      try {
        let loaded = false;
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase
            .from('products')
            .select('id, name, basePrice, imageUrl, hasVariants, variants, slug')
            .eq('isAvailable', true)
            .order('sortOrder');
          if (!error && data && data.length > 0) {
            setProducts(
              data.map((p) => ({
                ...p,
                basePrice: p.basePrice ?? (p as any).price ?? 0,
                variants: p.variants
                  ? (typeof p.variants === 'string'
                      ? JSON.parse(p.variants)
                      : p.variants
                    ).map((v: { name?: string; label?: string; price: number }) => ({
                      label: v.name ?? v.label ?? '',
                      price: v.price,
                    }))
                  : null,
              }))
            );
            loaded = true;
          }
        }
        if (!loaded) {
          const res = await fetch('/api/products');
          if (res.ok) setProducts(await res.json());
        }
      } catch (e) {
        console.warn('[UnifiedAssistant] Produkte konnten nicht geladen werden:', e);
        try {
          const res = await fetch('/api/products');
          if (res.ok) setProducts(await res.json());
        } catch {}
      }
    }
    loadProducts();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // PA-0 Owner UX Direction #2: "USTA FRAGEN" in Hero öffnet denselben, bereits
  // bestehenden Assistenten — kein neuer AI-Entry-Point.
  useEffect(() => onUstaOpen(() => setIsOpen(true)), []);

  const conversation = useConversation({
    volume: 1,
    onConnect: () => {
      console.log('[UnifiedAssistant] Voice verbunden');
      setMicError(null);
    },
    onDisconnect: () => {
      console.log('[UnifiedAssistant] Voice getrennt');
      // Show brief disconnect message if user was connected
      if (mode === 'voice') {
        setMicError('Verbindung wurde getrennt. Tippe den Knopf zum erneuten Verbinden.');
      }
    },
    onError: (event?: unknown) => {
      const e = event as { error_type?: string; message?: string } | undefined;
      const msg = e?.message ?? (e?.error_type ?? 'Unbekannter Fehler');
      console.error('[UnifiedAssistant] Voice Fehler:', msg);
      setMicError(`Verbindungsfehler: ${msg}`);
    },
    clientTools: {
      get_menu: async () =>
        JSON.stringify(
          products.map((p) => ({
            id: p.id,
            name: p.name,
            priceEuro: (p.basePrice / 100).toFixed(2),
            variants:
              p.variants?.map((v) => ({
                name: v.label,
                priceEuro: (v.price / 100).toFixed(2),
              })) ?? null,
          }))
        ),

      add_to_cart: async (params: {
        productId: number;
        productName: string;
        quantity?: number;
        variant?: string;
        extras?: string[];
      }) => {
        const product = products.find((p) => p.id === params.productId);
        if (!product) return `Artikel "${params.productName}" nicht gefunden.`;

        let price = product.basePrice;
        if (params.variant && product.variants) {
          const v = product.variants.find(
            (v) => v.label.toLowerCase() === params.variant?.toLowerCase()
          );
          if (v) price = v.price;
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
        setCartAdded((prev) => prev + qty);
        openCart(true);
        toast.success(
          `🎤 ${qty}× ${product.name}${params.variant ? ` (${params.variant})` : ''} hinzugefügt`,
          { duration: 3000 }
        );
        return `${qty}\u00d7 ${product.name} hinzugef\u00fcgt. Preis: ${((price * qty) / 100).toFixed(2)} \u20ac.`;
      },

      open_cart: async () => {
        openCart(true);
        return 'Warenkorb geöffnet.';
      },

      close_cart: async () => {
        openCart(false);
        return 'Warenkorb geschlossen.';
      },

      get_cart: async () => {
        const lines = cartItems.map((i) => ({
          productId: i.id,
          name: i.name,
          variant: i.variant ?? null,
          extras: i.extras ?? [],
          quantity: i.quantity,
          lineTotalEuro: ((i.price * i.quantity) / 100).toFixed(2),
        }));
        return JSON.stringify({
          items: lines,
          itemCount: getTotalItems(),
          totalEuro: (getTotalPrice() / 100).toFixed(2),
        });
      },

      remove_from_cart: async (params: {
        productId: number;
        variant?: string;
        extras?: string[];
      }) => {
        removeItem(params.productId, params.variant, params.extras);
        openCart(true);
        toast.info('🎤 Artikel entfernt');
        return 'Entfernt.';
      },

      update_quantity: async (params: {
        productId: number;
        quantity: number;
        variant?: string;
        extras?: string[];
      }) => {
        updateQuantity(params.productId, params.quantity, params.variant, params.extras);
        openCart(true);
        return `Menge auf ${params.quantity} gesetzt.`;
      },

      clear_cart: async () => {
        clearCart();
        openCart(true);
        toast.info('🎤 Warenkorb geleert');
        return 'Warenkorb ist jetzt leer.';
      },

      checkout: async () => {
        if (cartItems.length === 0) return 'Warenkorb ist leer – bitte erst Artikel hinzufügen.';
        openCart(false);
        window.location.assign('/checkout');
        return `Weiterleitung zum Checkout. Gesamtbetrag: ${(getTotalPrice() / 100).toFixed(2)} €.`;
      },

      // ── Gamification Tools (Döner-Quest) ──
      get_user_status: async (params: { phoneHash: string }) => {
        try {
          const res = await fetch(`/api/gamification/status/${params.phoneHash}`);
          if (!res.ok) return 'Gamification nicht verfügbar.';
          const data = await res.json();
          return JSON.stringify({
            xp: data.currentXp,
            tier: data.tierLabel,
            totalOrders: data.totalOrders,
            streak: data.streakWeeks,
            achievements: data.unlockedAchievements?.length ?? 0,
            nextTier: data.nextTier
              ? `${data.nextTier.xpNeeded} XP bis ${data.nextTier.tier.label}`
              : 'Maximalstufe erreicht!',
          });
        } catch {
          return 'Gamification nicht verfügbar.';
        }
      },

      // Kein grant_quest_xp-Tool mehr (P0-4, 2026-11-10): die KI darf Loyalty-Werte
      // nur erklären (get_user_status), niemals selbst XP vergeben oder Rabatte
      // mutieren. XP wird ausschließlich serverseitig beim Order-Delivered-Übergang
      // vergeben (server/loyalty.ts) — dafür gibt es keinen von außen aufrufbaren
      // Endpunkt mehr, auch nicht für diesen Tool-Call.

      unlock_easter_egg: async (params: {
        phoneHash: string;
        codeword: string;
      }) => {
        try {
          const res = await fetch('/api/gamification/easter-egg', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(params),
          });
          if (!res.ok) return 'Easter Egg konnte nicht geprüft werden.';
          const data = await res.json();
          if (!data.found) return 'Kein Easter Egg gefunden. Weiter versuchen!';
          if (data.alreadyUnlocked) return `"${data.achievement}" hast du schon freigeschaltet!`;
          toast.success(`🥚 Easter Egg: ${data.achievement}! +${data.xpGranted} XP`, { duration: 5000 });
          return `Easter Egg "${data.achievement}" freigeschaltet! +${data.xpGranted} XP. Jetzt ${data.currentXp} XP (${data.tierLabel}).`;
        } catch {
          return 'Easter Egg konnte nicht geprüft werden.';
        }
      },
    },
  });

  const isVoiceConnected = conversation.status === 'connected';
  const isVoiceConnecting = conversation.status === 'connecting';
  const isSpeaking = conversation.isSpeaking;

  const handleStartVoice = useCallback(async () => {
    if (!AGENT_ID || AGENT_ID === 'DEIN_AGENT_ID_HIER') {
      setMicError('Kein Voice Agent konfiguriert.');
      return;
    }
    // EU AI Act Art. 50 — Transparenzpflicht vor erstem Sprach-Connect
    if (!hasAiConsent()) {
      setShowAiDisclosure(true);
      return;
    }
    setMicError(null);

    // Step 1: Force-unlock audio on iOS Safari
    // iOS requires a user gesture to start audio. We play a silent buffer to unlock.
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      // Play a tiny silent buffer to fully unlock audio output
      const buffer = audioCtx.createBuffer(1, 1, 22050);
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtx.destination);
      source.start(0);
      // Keep context alive briefly then close
      await new Promise((r) => setTimeout(r, 100));
      audioCtx.close();
    } catch (e) {
      console.warn('[Voice] AudioContext unlock failed (non-critical):', e);
    }

    // Also unlock via HTML Audio element (belt-and-suspenders for iOS)
    try {
      const silentAudio = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=');
      silentAudio.volume = 0.01;
      await silentAudio.play().catch(() => {});
      silentAudio.pause();
    } catch (e) {
      console.warn('[Voice] HTML Audio unlock failed (non-critical):', e);
    }

    // Step 2: Request microphone
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      console.error('[Voice] Mic error:', err);
      setMicError('Mikrofonzugriff verweigert. Bitte in den Browser-Einstellungen erlauben.');
      return;
    }

    // Step 3: Connect to ElevenLabs
    try {
      await new Promise((r) => setTimeout(r, 300));
      await conversation.startSession({ agentId: AGENT_ID, connectionType: 'webrtc' });
    } catch (err: any) {
      console.error('[Voice] ElevenLabs connection error:', err);
      const msg = err?.message || err?.toString?.() || 'Unbekannter Fehler';
      setMicError(`Verbindung zu Usta fehlgeschlagen: ${msg}`);
    }
  }, [conversation]);

  const handleStopVoice = useCallback(async () => {
    await conversation.endSession();
  }, [conversation]);

  const handleToggleVoice = useCallback(async () => {
    if (mode === 'voice') {
      if (isVoiceConnected) await handleStopVoice();
      setMode('chat');
    } else {
      setMode('voice');
      // Small delay to let UI switch, then auto-connect
      setTimeout(() => handleStartVoice(), 200);
    }
  }, [mode, isVoiceConnected, handleStopVoice, handleStartVoice]);

  const handleClose = useCallback(async () => {
    if (isVoiceConnected) await conversation.endSession();
    setIsOpen(false);
    setMode('chat');
  }, [isVoiceConnected, conversation]);

  const handleSend = async (text?: string) => {
    const msg = text ?? input;
    if (!msg.trim() || isLoading) return;
    setShowQuickReplies(false);
    setMessages((prev) => [...prev, { role: 'user', content: msg }]);
    setInput('');
    setIsLoading(true);
    try {
      const response = await chatMutation.mutateAsync({
        message: msg,
        conversationHistory: messages,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            typeof response.message === 'string'
              ? response.message
              : JSON.stringify(response.message),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Hoppla, da hat was nicht geklappt. Versuch es nochmal!' },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const hasVoice = AGENT_ID && AGENT_ID !== 'DEIN_AGENT_ID_HIER';

  return (
    <>
      {/* EU AI Act Art. 50 — KI-Transparenz-Dialog vor erstem Sprach-Connect */}
      <AnimatePresence>
        {showAiDisclosure && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-disclosure-title"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="w-full max-w-md rounded-2xl bg-background border border-primary/30 shadow-2xl p-6"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center">
                  <ChefHat className="w-5 h-5 text-primary" />
                </div>
                <h2 id="ai-disclosure-title" className="text-lg font-semibold text-foreground">
                  Du sprichst mit einer KI
                </h2>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                Usta ist unser <strong>KI-Bestellassistent</strong>, kein Mitarbeiter.
                Er nutzt Sprach- und Textmodelle von ElevenLabs (USA) und Anthropic (USA).
                Deine Sprachdaten werden nur zur Bestellabwicklung verarbeitet und
                nicht zum Modell-Training genutzt.
              </p>
              <p className="text-xs text-muted-foreground mb-4">
                Du kannst jederzeit zu einem Menschen wechseln – sag einfach
                „Mitarbeiter" oder ruf uns an: <a href="tel:+497051927587" className="text-primary underline">+49 7051 927587</a>.
                Details: <a href="/ki-transparenz" className="text-primary underline">KI-Transparenz</a>.
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowAiDisclosure(false)}
                >
                  Abbrechen
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => {
                    grantAiConsent();
                    setShowAiDisclosure(false);
                    setTimeout(() => handleStartVoice(), 50);
                  }}
                >
                  Verstanden, starten
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating trigger button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className={`usta-trigger${getTotalItems() > 0 ? ' usta-trigger--lifted' : ''} fixed right-4 sm:right-6 z-50 flex flex-col items-center gap-1.5`}
            aria-label="Usta öffnen"
          >
            <div
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-2xl relative"
              style={{
                background: 'linear-gradient(135deg, #111 0%, #1a1a1a 100%)',
                border: '1px solid rgba(200,169,81,0.6)',
                boxShadow: '0 0 24px rgba(200,169,81,0.35), 0 8px 32px rgba(0,0,0,0.6)',
              }}
            >
              <ChefHat className="w-7 h-7" style={{ color: '#C8A951' }} />
              <span className="absolute inset-0 rounded-full animate-ping" style={{ background: 'rgba(200,169,81,0.15)' }} />
            </div>
            <span
              className="text-xs font-bold tracking-[0.2em] uppercase px-2.5 py-0.5"
              style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', color: '#C8A951', border: '1px solid rgba(200,169,81,0.2)' }}
            >
              Usta
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Main panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 80, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 80, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[360px] z-50 rounded-3xl overflow-hidden shadow-2xl flex flex-col"
            style={{
              height: 'min(600px, calc(100dvh - 80px))',
              background: 'linear-gradient(145deg, #0d0d0d 0%, #111111 100%)',
              border: '1px solid rgba(200,169,81,0.25)',
              boxShadow: '0 0 40px rgba(200,169,81,0.08), 0 24px 64px rgba(0,0,0,0.8)',
            }}
          >
            {/* ── Header ── */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/5 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{
                    background: 'rgba(200,169,81,0.12)',
                    border: '1px solid rgba(200,169,81,0.35)',
                  }}
                >
                  <ChefHat className="w-4 h-4" style={{ color: '#C8A951' }} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold text-white">Usta</p>
                    <span
                      title="KI-Assistent gemäß EU AI Act Art. 50"
                      aria-label="KI-Assistent"
                      className="text-[9px] font-bold uppercase tracking-wide bg-primary/25 text-primary-foreground/90 px-1.5 py-0.5 rounded border border-primary/40"
                    >
                      KI
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: '#C8A951', boxShadow: '0 0 6px rgba(200,169,81,0.7)' }}
                    />
                    <p className="text-xs" style={{ color: 'rgba(200,169,81,0.7)' }}>
                      {mode === 'voice'
                        ? isVoiceConnected
                          ? isSpeaking
                            ? 'Usta spricht...'
                            : 'Spricht gerne mit dir...'
                          : isVoiceConnecting
                          ? 'Verbinde...'
                          : 'Sprachmodus'
                        : 'Online · antwortet sofort'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {cartAdded > 0 && (
                  <div className="flex items-center gap-1 px-2 py-1" style={{ background: 'rgba(200,169,81,0.12)', border: '1px solid rgba(200,169,81,0.3)' }}>
                    <ShoppingCart className="w-3 h-3" style={{ color: '#C8A951' }} />
                    <span className="text-xs font-bold" style={{ color: '#C8A951' }}>{cartAdded}</span>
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

            {/* ── Mode tabs ── */}
            {hasVoice && (
              <div
                className="flex mx-4 mt-3 mb-1 rounded-xl p-1 flex-shrink-0 gap-1"
                style={{ background: 'rgba(255,255,255,0.05)' }}
              >
                <button
                  onClick={() => {
                    if (mode === 'voice' && isVoiceConnected) handleStopVoice();
                    setMode('chat');
                  }}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all active:scale-95"
                  style={
                    mode === 'chat'
                      ? {
                          background: 'rgba(200,169,81,0.15)',
                          color: '#C8A951',
                          border: '1px solid rgba(200,169,81,0.4)',
                        }
                      : { color: 'rgba(255,255,255,0.35)' }
                  }
                >
                  <Send className="w-4 h-4" />
                  Schreiben
                </button>
                <button
                  onClick={handleToggleVoice}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all active:scale-95"
                  style={
                    mode === 'voice'
                      ? {
                          background: isVoiceConnected
                            ? 'rgba(220,38,38,0.2)'
                            : 'rgba(200,169,81,0.15)',
                          color: isVoiceConnected ? '#f87171' : '#C8A951',
                          border: `1px solid ${isVoiceConnected ? 'rgba(220,38,38,0.3)' : 'rgba(200,169,81,0.4)'}`,
                        }
                      : { color: 'rgba(255,255,255,0.35)' }
                  }
                >
                  <Mic className="w-4 h-4" />
                  {mode === 'voice' && isVoiceConnected ? 'Verbunden' : 'Sprechen'}
                </button>
              </div>
            )}

            {/* ── Messages (chat mode) ── */}
            {mode === 'chat' && (
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0">
                {messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'assistant' && (
                      <div
                        className="w-6 h-6 rounded-lg flex items-center justify-center mr-2 mt-1 flex-shrink-0"
                        style={{ background: 'rgba(200,169,81,0.12)' }}
                      >
                        <ChefHat className="w-3 h-3" style={{ color: '#C8A951' }} />
                      </div>
                    )}
                    <div
                      className="max-w-[82%] rounded-2xl px-4 py-2.5 text-sm"
                      style={
                        msg.role === 'user'
                          ? {
                              background: 'linear-gradient(135deg, rgba(200,169,81,0.25), rgba(200,169,81,0.15))',
                              border: '1px solid rgba(200,169,81,0.4)',
                              color: 'white',
                            }
                          : {
                              background: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(255,255,255,0.08)',
                              color: 'rgba(255,255,255,0.9)',
                            }
                      }
                    >
                      {msg.role === 'assistant' ? (
                        <Streamdown>{msg.content}</Streamdown>
                      ) : (
                        <p>{msg.content}</p>
                      )}
                    </div>
                  </motion.div>
                ))}

                {isLoading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex justify-start items-center gap-2"
                  >
                    <div
                      className="w-6 h-6 rounded-lg flex items-center justify-center"
                      style={{ background: 'rgba(22,163,74,0.2)' }}
                    >
                      <ChefHat className="w-3 h-3 text-green-400" />
                    </div>
                    <div
                      className="rounded-2xl px-4 py-3"
                      style={{
                        background: 'rgba(255,255,255,0.06)',
                        border: '1px solid rgba(255,255,255,0.08)',
                      }}
                    >
                      <div className="flex gap-1">
                        {[0, 150, 300].map((d) => (
                          <div
                            key={d}
                            className="w-2 h-2 rounded-full animate-bounce"
                            style={{ background: '#C8A951', animationDelay: `${d}ms` }}
                          />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {showQuickReplies && messages.length === 1 && !isLoading && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="flex flex-wrap gap-2 pt-1"
                  >
                    {QUICK_REPLIES.map((q) => (
                      <button
                        key={q}
                        onClick={() => handleSend(q)}
                        className="text-xs px-3 py-1.5 transition-all"
                        style={{
                          background: 'rgba(200,169,81,0.08)',
                          border: '1px solid rgba(200,169,81,0.22)',
                          color: '#C8A951',
                          borderRadius: 0,
                        }}
                        onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = 'rgba(200,169,81,0.18)'}
                        onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = 'rgba(200,169,81,0.08)'}
                      >
                        {q}
                      </button>
                    ))}
                    {/* PA-0 Owner UX Direction #3: Kunde darf nie zur AI-Interaktion
                        gezwungen werden — dezenter, immer vorhandener Skip. */}
                    <button
                      onClick={() => setShowQuickReplies(false)}
                      className="text-xs px-3 py-1.5 transition-all"
                      style={{
                        background: 'transparent',
                        border: '1px solid rgba(255,255,255,0.12)',
                        color: 'rgba(255,255,255,0.4)',
                        borderRadius: 0,
                      }}
                    >
                      Überspringen
                    </button>
                  </motion.div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}

            {/* ── Voice mode content ── */}
            {mode === 'voice' && (
              <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6">
                {micError && (
                  <div className="flex items-start gap-2 text-red-400 text-xs text-center">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{micError}</span>
                  </div>
                )}

                {/* Pulsing orb */}
                <div className="relative flex items-center justify-center">
                  {isVoiceConnected && (
                    <>
                      <span
                        className="absolute rounded-full animate-ping"
                        style={{
                          width: 120,
                          height: 120,
                          background: isSpeaking
                            ? 'rgba(96,165,250,0.12)'
                            : 'rgba(220,38,38,0.12)',
                        }}
                      />
                      <span
                        className="absolute rounded-full animate-ping"
                        style={{
                          width: 90,
                          height: 90,
                          animationDelay: '0.3s',
                          background: isSpeaking
                            ? 'rgba(96,165,250,0.15)'
                            : 'rgba(220,38,38,0.15)',
                        }}
                      />
                    </>
                  )}
                  <motion.button
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={isVoiceConnected ? handleStopVoice : handleStartVoice}
                    disabled={isVoiceConnecting}
                    className="relative w-24 h-24 rounded-full flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: isVoiceConnected
                        ? isSpeaking
                          ? 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)'
                          : 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)'
                        : 'linear-gradient(135deg, #C8A951 0%, #a88730 100%)',
                      boxShadow: isVoiceConnected
                        ? isSpeaking
                          ? '0 0 36px rgba(37,99,235,0.5)'
                          : '0 0 36px rgba(220,38,38,0.5)'
                        : '0 0 28px rgba(200,169,81,0.4)',
                    }}
                  >
                    {isVoiceConnecting ? (
                      <Loader2 className="w-8 h-8 text-white animate-spin" />
                    ) : isVoiceConnected ? (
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

                {/* Status text */}
                <div className="text-center space-y-1">
                  {isVoiceConnecting && (
                    <p className="text-yellow-400/80 text-sm">Verbinde mit Usta...</p>
                  )}
                  {isVoiceConnected && !isSpeaking && (
                    <>
                      <p className="text-sm font-semibold" style={{ color: '#C8A951' }}>🎤 Sprich jetzt!</p>
                      <p className="text-white/30 text-xs">Roten Knopf drücken zum Auflegen</p>
                    </>
                  )}
                  {isVoiceConnected && isSpeaking && (
                    <>
                      <p className="text-blue-400 text-sm font-semibold">🔊 Usta spricht...</p>
                      <p className="text-white/30 text-xs">Einfach drüberreden zum Unterbrechen</p>
                    </>
                  )}
                  {!isVoiceConnected && !isVoiceConnecting && !micError && (
                    <>
                      <p className="text-white/70 text-base font-medium">Drück den Knopf und sprich!</p>
                      <p className="text-xs mt-1" style={{ color: 'rgba(200,169,81,0.5)' }}>
                        z.B. „Einen Jumbo Döner mit Joghurtsauce"
                      </p>
                    </>
                  )}
                </div>

                {/* Status badge */}
                <div
                  className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium"
                  style={{
                    background: isVoiceConnected
                      ? 'rgba(200,169,81,0.1)'
                      : 'rgba(255,255,255,0.04)',
                    border: isVoiceConnected
                      ? '1px solid rgba(200,169,81,0.3)'
                      : '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 0,
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      background: isVoiceConnected
                        ? '#C8A951'
                        : isVoiceConnecting
                        ? '#ca8a04'
                        : '#6b7280',
                      boxShadow: isVoiceConnected ? '0 0 6px #C8A951' : 'none',
                    }}
                  />
                  <span
                    style={{
                      color: isVoiceConnected
                        ? '#C8A951'
                        : isVoiceConnecting
                        ? '#fbbf24'
                        : 'rgba(255,255,255,0.4)',
                    }}
                  >
                    {isVoiceConnected
                      ? 'Verbunden'
                      : isVoiceConnecting
                      ? 'Verbinde...'
                      : 'Nicht verbunden'}
                  </span>
                </div>
              </div>
            )}

            {/* ── Chat input bar (only in chat mode) ── */}
            {mode === 'chat' && (
              <div
                className="p-3 border-t border-white/5 flex-shrink-0"
                style={{ background: 'rgba(0,0,0,0.35)' }}
              >
                <div className="flex gap-2 items-center">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                    placeholder="Schreib Usta..."
                    disabled={isLoading}
                    className="flex-1 text-sm bg-transparent text-white outline-none px-0 py-2"
                    style={{
                      borderBottom: '1px solid rgba(200,169,81,0.25)',
                      color: '#fff',
                      fontFamily: '"Inter", sans-serif',
                    }}
                    onFocus={e => (e.target as HTMLInputElement).style.borderBottomColor = '#C8A951'}
                    onBlur={e => (e.target as HTMLInputElement).style.borderBottomColor = 'rgba(200,169,81,0.25)'}
                  />
                  <button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || isLoading}
                    className="w-8 h-8 flex items-center justify-center flex-shrink-0 disabled:opacity-30"
                    style={{ background: '#C8A951', color: '#000', transition: 'opacity 0.2s' }}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                  {hasVoice && (
                    <button
                      onClick={handleToggleVoice}
                      className="w-8 h-8 flex items-center justify-center flex-shrink-0 transition-all"
                      style={{
                        border: '1px solid rgba(200,169,81,0.25)',
                        color: '#C8A951',
                      }}
                      onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.background = 'rgba(200,169,81,0.1)'}
                      onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.background = 'transparent'}
                      title="Zu Sprachmodus wechseln"
                    >
                      <Mic className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
