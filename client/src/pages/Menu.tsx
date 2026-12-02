import { useCategories, useProducts } from "@/hooks/useMenu";
import { getProductImage } from "@/lib/productImages";
import { Button } from "@/components/ui/button";
import { ShoppingCart, User, Save, Check, LogIn, MapPin, Phone, RefreshCw } from "lucide-react";
import { useLocation } from "wouter";
import { useState, useEffect, Suspense, lazy } from "react";
import { useMotionPreference } from "@/contexts/MotionPreferenceContext";

import { ProductCard } from "@/components/ProductCard";
import OpeningHoursWidget from "@/components/OpeningHoursWidget";
import XpBadge from "@/components/XpBadge";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useCart } from "@/contexts/CartContext";
import CartSidebar from "@/components/CartSidebar";
import CartFlight from "@/components/CartFlight";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// PA-0 Emergency Stabilization (2026-11-14), Phase D: Hero3D (Video/3D-Immersiv-Effekt)
// war fehlerhaft/instabil und wird NICHT repariert, sondern durch ein statisches Bild +
// klare Marken-/Bestellinformation ersetzt (Owner-Entscheidung). UnifiedAssistant bleibt
// lazy, da es weiterhin ein Chat/Voice-Widget ist, das der Nutzer erst bei Interaktion
// braucht — das ändert nichts an der Stabilisierung.
const UnifiedAssistant = lazy(() => import("@/components/UnifiedAssistant"));
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loadProfile, saveProfile, type CustomerProfile } from "./MeinKonto";
import { SplitReveal } from "@/components/SplitReveal";
import { SignatureShowcase } from "@/components/SignatureShowcase";

export default function Menu() {
  const { data: categories, isLoading: categoriesLoading, isError: categoriesError, refetch: refetchCategories } = useCategories();
  const { data: products, isLoading: productsLoading, isError: productsError, refetch: refetchProducts } = useProducts();
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedDiet, setSelectedDiet] = useState<'alle' | 'vegetarisch' | 'vegan' | 'scharf'>('alle');

  const { addItem, getTotalItems, setIsOpen, orderType, setOrderType } = useCart();
  const { reducedMotion, toggleMotion } = useMotionPreference();
  const [, setLocation] = useLocation();
  const [phoneHash] = useState<string | null>(() => {
    try { return localStorage.getItem('calwer-phone-hash'); } catch { return null; }
  });
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [loginProfile, setLoginProfile] = useState<CustomerProfile>({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    deliveryStreet: '',
    deliveryHouseNumber: '',
    deliveryFloor: '',
    deliveryPostalCode: '75365',
    deliveryCity: 'Calw',
  });
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const saved = loadProfile();
    if (saved) {
      setLoginProfile(saved);
      setIsLoggedIn(true);
    }
  }, []);
  
  const handleAddToCart = (product: any, quantity: number, selectedExtras?: string[], selectedVariantIndex?: number) => {
    // Use product.basePrice directly - it already contains the correct total price
    // (calculated by ProductCard for pizzas with size + extras, or menu items with extras)
    const totalPrice = product.basePrice;
    
    // Only set variant for real size variants (Pizza), not for extras (Döner)
    const variantName = selectedVariantIndex !== undefined && product.hasVariants && product.variants?.[selectedVariantIndex]
      ? product.variants[selectedVariantIndex].name
      : undefined;
    const isExtra = variantName && (variantName.startsWith('ohne') || variantName.startsWith('mit') || ['Joghurtsauce','Cocktailsauce','scharfe Sauce','Ketchup','Mayonnaise'].includes(variantName));
    const variant = isExtra ? undefined : variantName;
    
    for (let i = 0; i < quantity; i++) {
      addItem({
        id: product.id,
        name: product.name,
        price: totalPrice,
        imageUrl: getProductImage(product.slug, product.imageUrl),
        variant,
        extras: selectedExtras,
      });
    }
    toast.success(`${product.name} wurde zum Warenkorb hinzugefügt!`);
  };
  
  const totalItems = getTotalItems();

  // PA-0 Emergency Stabilization, Phase H: LOADING / ERROR / EMPTY / SUCCESS dürfen nicht
  // gleich aussehen. Vorher fiel ein kompletter API-Ausfall (Supabase UND lokale API)
  // still auf eine leere Produktliste zurück — der Kunde sah ein leeres Menü, das wie
  // "Restaurant hat nichts im Angebot" aussah, statt einen erkennbaren, behebbaren Fehler.
  if (categoriesLoading || productsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0a0a0a" }}>
        <div className="text-center">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-2 border-solid" style={{ borderColor: "rgba(200,169,81,0.15)", borderTopColor: "#C8A951" }} />
          <p className="mt-5 text-xs tracking-[0.4em] uppercase" style={{ color: "rgba(200,169,81,0.5)", fontFamily: '"Inter", sans-serif' }}>Lade Speisekarte...</p>
        </div>
      </div>
    );
  }

  if (categoriesError || productsError) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: "#0a0a0a" }}>
        <div className="text-center max-w-sm">
          <p className="text-sm font-semibold mb-2" style={{ color: "#fff" }}>Speisekarte konnte nicht geladen werden</p>
          <p className="text-xs mb-6" style={{ color: "rgba(255,255,255,0.4)" }}>
            Die Verbindung ist gerade gestört. Bitte versuche es erneut, oder ruf uns direkt an.
          </p>
          <div className="flex flex-col gap-3 items-center">
            <button
              onClick={() => { refetchCategories(); refetchProducts(); }}
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold tracking-[0.2em] uppercase"
              style={{ background: "#C8A951", color: "#000" }}
            >
              <RefreshCw className="h-4 w-4" />
              Erneut versuchen
            </button>
            <a href="tel:07051927587" className="flex items-center gap-2 text-xs tracking-[0.15em] uppercase" style={{ color: "rgba(200,169,81,0.7)" }}>
              <Phone className="h-3.5 w-3.5" />
              07051 927587
            </a>
          </div>
        </div>
      </div>
    );
  }

  const VEGGIE_CAT_IDS = [4, 9]; // Falafel, Salate
  const VEGGIE_KEYWORDS = ['vegetar', 'falafel', 'gemüse', 'caprese', 'margherita', 'funghi', 'quattro formaggi', 'spinat'];
  const VEGAN_KEYWORDS = ['vegan', 'falafel'];
  const SCHARF_KEYWORDS = ['scharf', 'hot', 'peperoni', 'jalapeño', 'chili'];

  // Owner-Feedback: ohne explizit gewähltes Feld zeigte die Seite beim Laden den
  // gesamten Katalog (alle Kategorien aneinandergehängt) statt nur Best of Month +
  // Menüs. Seit das "Alle"-Feld entfernt wurde, braucht "kein Feld gewählt" einen
  // konkreten Default — Menüs-Kategorie statt "alles".
  const menuCategoryId = categories?.find(c => c.name === "Menüs")?.id ?? null;
  const effectiveCategory = selectedCategory ?? menuCategoryId;

  const filteredProducts = products?.filter(p => {
    const catMatch = effectiveCategory === null || p.categoryId === effectiveCategory;
    if (!catMatch) return false;
    if (selectedDiet === 'alle') return true;
    const nameLower = (p.name + ' ' + (p.description || '')).toLowerCase();
    if (selectedDiet === 'vegetarisch') return VEGGIE_CAT_IDS.includes(p.categoryId) || VEGGIE_KEYWORDS.some(k => nameLower.includes(k));
    if (selectedDiet === 'vegan') return VEGAN_KEYWORDS.some(k => nameLower.includes(k));
    if (selectedDiet === 'scharf') return SCHARF_KEYWORDS.some(k => nameLower.includes(k));
    return true;
  });

  const featuredProducts = products?.filter(p => p.isFeatured) ?? [];

  return (
    <div className="min-h-screen bg-background">
      {/* PA-0 Emergency Stabilization, Phase D: statisches Hero-Bild statt instabilem
          Video-/3D-Effekt. /images/store-interior-new.jpg ist ein echtes, bereits im
          Projekt vorhandenes Ladenfoto — bewusst KEIN Fantasie-/Stock-Ersatz. Sobald der
          Owner ein finales Markenbild liefert, nur diese eine Zeile austauschen. */}
      <div className="relative" style={{ height: "min(70vh, 560px)", background: "#0a0a0a" }}>
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: "url(/images/store-interior-new.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(5,5,5,0.97) 0%, rgba(5,5,5,0.55) 55%, rgba(5,5,5,0.35) 100%)" }} />
        <div className="absolute inset-0 flex flex-col items-center justify-end text-center px-6 pb-10 sm:pb-14">
          <p className="text-[10px] tracking-[0.4em] uppercase mb-3" style={{ color: "rgba(200,169,81,0.7)" }}>
            Calw · Inselgasse 3 · Seit 1994
          </p>
          <h1
            className="font-black leading-none mb-4"
            style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "clamp(2.2rem, 7vw, 4.5rem)", color: "#fff", letterSpacing: "0.06em" }}
          >
            CALWER PIZZA &amp; KEBAP HAUS
          </h1>
          {/* PA-0 Owner UX Direction #2: BESTELLEN (primär) → #menu, direkt und schnell.
              SPEISEKARTE ANSEHEN (sekundär, schwächer gewichtet) → selbes Ziel, da
              Katalog-Browsing und Bestell-Einstieg in dieser App dieselbe Seite sind.
              "Usta fragen" hier auf Owner-Wunsch entfernt — Usta bleibt über den
              schwebenden Button unten rechts erreichbar. */}
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <a
              href="#menu"
              className="px-6 py-3 text-xs font-bold tracking-[0.25em] uppercase"
              style={{ background: "#C8A951", color: "#000" }}
            >
              Jetzt bestellen
            </a>
            <a
              href="#menu"
              className="px-5 py-3 text-xs font-bold tracking-[0.2em] uppercase border"
              style={{ color: "rgba(255,255,255,0.75)", borderColor: "rgba(255,255,255,0.25)" }}
            >
              Speisekarte ansehen
            </a>
            <a
              href="tel:07051927587"
              className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase"
              style={{ color: "#fff" }}
            >
              <Phone className="h-3.5 w-3.5" />
              07051 927587
            </a>
          </div>
        </div>
      </div>

      {/* PA-0 Cinematic Verification Fixes — Finding #5 (Hero→Signature Übergang):
          Hero endete bisher exakt an der eigenen Höhe, SignatureShowcase begann im
          nächsten Pixel — wirkte wie ein harter Schnitt statt ein Übergang. Micro-
          Polish ohne neues Pin/Parallax/Video/WebGL/Scroll-Engine: nur Atemraum plus
          derselbe schmale Gold-Trenner, der im Footer schon verwendet wird (rein
          statisch, keine neue Animation). SignatureShowcase.tsx selbst bleibt
          unverändert (bereits akzeptierte Struktur). */}
      <div className="flex justify-center" style={{ background: "#050505", paddingTop: "28px", paddingBottom: "28px" }}>
        <div style={{ width: "32px", height: "1px", background: "linear-gradient(to right, transparent, #C8A951, transparent)" }} />
      </div>

      {/* PA-0 Owner-Feedback #2: Signature Food Showcase VOR der Speisekarte/den
          Order-Controls, strukturell außerhalb jeder Grid-/Kategorie-Logik — genau
          eine Instanz, siehe SignatureShowcase.tsx für Root-Cause-Details zum
          ersetzten HorizontalShowcase. */}
      <SignatureShowcase />

      {/* Sticky Header — Sprungziel für die Hero-CTAs "Jetzt bestellen"/"Speisekarte
          ansehen" (href="#menu"). Das vorherige #menu-Ziel lag in CinematicSections.tsx
          (MenuIntro), die seit der Emergency-Stabilization nicht mehr gerendert wird —
          #menu zeigte dadurch ins Leere. */}
      <header
        id="menu"
        className="sticky top-0 z-50 border-b"
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          background: "rgba(5,5,5,0.92)",
          backdropFilter: "blur(24px)",
          borderColor: "rgba(200,169,81,0.15)",
        }}
      >
        <div className="container py-2 sm:py-3">
          <div className="flex items-center justify-between">
            <div>
              <SplitReveal
                as="h2"
                type="words"
                className="text-white"
                style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "clamp(1.2rem, 3vw, 1.8rem)", letterSpacing: "0.08em" }}
                start="top 100%"
              >
                Unsere Speisekarte
              </SplitReveal>
              <p className="text-[10px] tracking-[0.25em] uppercase" style={{ color: "rgba(200,169,81,0.5)" }}>+49 7051 927587</p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              {phoneHash && <XpBadge phoneHash={phoneHash} compact />}
              <button
                onClick={() => isLoggedIn ? setLocation('/mein-konto') : setShowLoginDialog(true)}
                title={isLoggedIn ? 'Mein Konto & Punkte' : 'Anmelden'}
                className="relative flex items-center justify-center w-9 h-9"
                style={{ border: "1px solid rgba(200,169,81,0.2)", color: "rgba(200,169,81,0.7)" }}
              >
                <User className="h-4 w-4" />
                {isLoggedIn && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full" style={{ background: "#C8A951" }} />
                )}
              </button>
              <button
                id="cart-button-header"
                className="relative flex items-center gap-2 px-4 py-2 text-xs font-bold tracking-[0.2em] uppercase"
                style={{
                  background: "rgba(200,169,81,0.1)",
                  border: "1px solid rgba(200,169,81,0.4)",
                  color: "#C8A951",
                  transition: "background 0.2s",
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(200,169,81,0.2)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(200,169,81,0.1)"; }}
                onClick={() => setIsOpen(true)}
              >
                <ShoppingCart className="h-4 w-4" />
                <span className="hidden sm:inline">Warenkorb</span>
                {totalItems > 0 && (
                  <span
                    className="absolute -top-2 -right-2 flex items-center justify-center w-5 h-5 text-[10px] font-black rounded-full"
                    style={{ background: "#C8A951", color: "#000" }}
                  >
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Delivery / Pickup Toggle + Diet Filters */}
      <div
        className="sticky z-40 border-b"
        style={{
          top: "52px",
          background: "rgba(5,5,5,0.92)",
          backdropFilter: "blur(24px)",
          borderColor: "rgba(200,169,81,0.1)",
        }}
      >
        <div className="container py-2 flex flex-col gap-2">
          {/* Row 1: Delivery toggle + Diet filters */}
          <div className="flex items-center justify-between gap-3">
            {/* Lieferung / Abholung */}
            <div role="radiogroup" aria-label="Lieferung oder Abholung" className="flex items-center gap-0 flex-shrink-0" style={{ border: "1px solid rgba(200,169,81,0.2)", overflow: "hidden" }}>
              {(['delivery', 'pickup'] as const).map((mode) => {
                const active = orderType === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setOrderType(mode)}
                    className="text-[9px] tracking-[0.2em] uppercase font-black px-3 py-1.5"
                    style={{
                      background: active ? "#C8A951" : "transparent",
                      color: active ? "#000" : "rgba(200,169,81,0.5)",
                      transition: "all 0.2s",
                    }}
                  >
                    {mode === 'delivery' ? '🛵 ~35 Min' : '🏃 ~15 Min'}
                  </button>
                );
              })}
            </div>

            {/* Diet filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
              {([
                { key: 'alle', label: 'Alle' },
                { key: 'vegetarisch', label: '🌿 Vegetarisch' },
                { key: 'vegan', label: '🌱 Vegan' },
                { key: 'scharf', label: '🌶 Scharf' },
              ] as const).map(({ key, label }) => {
                const active = selectedDiet === key;
                return (
                  <button
                    key={key}
                    onClick={() => setSelectedDiet(key)}
                    className="whitespace-nowrap text-[9px] tracking-[0.15em] uppercase font-bold px-3 py-1.5 flex-shrink-0"
                    style={{
                      background: active ? "rgba(200,169,81,0.15)" : "transparent",
                      border: `1px solid ${active ? "rgba(200,169,81,0.55)" : "rgba(255,255,255,0.07)"}`,
                      // PA-0 Owner-Feedback #9: 0.35 auf Schwarz lag bei ~3,1:1 Kontrast
                      // (WCAG-AA braucht 4,5:1 für so kleinen Text). 0.6 liegt bei ~7,3:1.
                      color: active ? "#C8A951" : "rgba(255,255,255,0.6)",
                      transition: "all 0.2s",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Category pills */}
          <motion.div
            className="flex gap-2 overflow-x-auto pb-1"
            style={{ scrollbarWidth: "none" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            {(categories?.map(c => ({ id: c.id as number | null, name: c.name })) ?? []).map((cat, idx) => {
              const active = effectiveCategory === cat.id;
              return (
                <motion.button
                  key={cat.id ?? "all"}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  onClick={() => setSelectedCategory(cat.id)}
                  className="whitespace-nowrap text-[10px] tracking-[0.2em] uppercase font-bold px-4 py-1.5 flex-shrink-0"
                  style={{
                    background: active ? "rgba(200,169,81,0.15)" : "transparent",
                    border: `1px solid ${active ? "rgba(200,169,81,0.6)" : "rgba(255,255,255,0.08)"}`,
                    // PA-0 Owner-Feedback #9: 0.4 auf Schwarz lag bei ~3,8:1, unter AA (4,5:1).
                    color: active ? "#C8A951" : "rgba(255,255,255,0.6)",
                    transition: "all 0.2s",
                  }}
                >
                  {cat.name}
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </div>

      {/* Best of Month Carousel */}
      {/* PA-0 Owner-Feedback #6: Best of Month nur im Einstieg ("Alle"), nicht mitten
          im Category-Flow — sonst wirkt es wie ein zusätzlicher, unpassender Block
          innerhalb von Pizza/Döner/etc. */}
      {selectedCategory === null && featuredProducts.length > 0 && (
        <div className="relative overflow-hidden py-8 sm:py-12" style={{ background: "rgba(5,5,5,0.95)", borderBottom: "1px solid rgba(200,169,81,0.1)" }}>
          <div className="container">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-[9px] tracking-[0.5em] uppercase mb-1" style={{ color: "rgba(200,169,81,0.5)", fontFamily: '"Inter", sans-serif' }}>
                  Unsere Empfehlung
                </p>
                <SplitReveal
                  as="h3"
                  type="words"
                  style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "clamp(1.6rem, 4vw, 2.8rem)", color: "#C8A951", letterSpacing: "0.08em" }}
                  start="top 95%"
                >
                  Best of Month
                </SplitReveal>
              </div>
              <div style={{ width: "40px", height: "1px", background: "linear-gradient(to right, #C8A951, transparent)" }} />
            </div>
            <div className="flex gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: "none" }}>
              {featuredProducts.map((product, idx) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.07, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-shrink-0 relative overflow-hidden group"
                  style={{
                    width: "clamp(160px, 22vw, 220px)",
                    background: "linear-gradient(145deg, #141414 0%, #0c0c0c 100%)",
                    border: "1px solid rgba(200,169,81,0.18)",
                    cursor: "pointer",
                    transition: "border-color 0.3s, box-shadow 0.3s",
                  }}
                  whileHover={{ y: -4, boxShadow: "0 12px 40px rgba(200,169,81,0.15)" }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(200,169,81,0.55)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(200,169,81,0.18)"; }}
                >
                  <div className="relative overflow-hidden" style={{ height: "110px" }}>
                    <img
                      src={getProductImage(product.slug, product.imageUrl ?? undefined)}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(10,10,10,0.85) 0%, transparent 60%)" }} />
                    <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5" style={{ background: "rgba(200,169,81,0.9)", borderRadius: 0 }}>
                      <span style={{ fontSize: "7px", fontWeight: 900, letterSpacing: "0.2em", color: "#000", textTransform: "uppercase" }}>★ TOP</span>
                    </div>
                  </div>
                  <div className="p-3">
                    <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: "1rem", color: "#fff", letterSpacing: "0.06em", lineHeight: 1.1, marginBottom: "4px" }}>
                      {product.name}
                    </p>
                    <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: "1.1rem", color: "#C8A951" }}>
                      {(product.basePrice / 100).toLocaleString('de-DE', { minimumFractionDigits: 2 })} €
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Products Grid */}
      <main data-atmosphere="menu" className="container py-4 sm:py-16 relative">
        {/* Dining Area Background */}
        <div
          className="fixed inset-0 -z-10"
          style={{
            backgroundImage: 'url(/images/dining-area.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        />
        <div className="fixed inset-0 -z-10 bg-gradient-to-b from-black/60 via-black/50 to-black/70" />
        {/* PA-0 Phase H: EMPTY (0 Treffer bei aktivem Filter) muss sich sichtbar von
            SUCCESS unterscheiden — sonst wirkt ein zu enger Filter wie ein Fehler. */}
        {filteredProducts?.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>Keine Gerichte für diese Auswahl gefunden.</p>
            <button
              onClick={() => { setSelectedCategory(null); setSelectedDiet('alle'); }}
              className="mt-4 text-xs tracking-[0.2em] uppercase"
              style={{ color: "#C8A951" }}
            >
              Filter zurücksetzen
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {filteredProducts?.map((product, idx) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: "-8%" }}
              transition={{
                duration: 0.6,
                delay: (idx % 4) * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <ProductCard
                product={product as any}
                index={idx}
                onAddToCart={handleAddToCart}
              />
            </motion.div>
          ))}
        </div>
        )}
      </main>

      {/* Unified Assistant (Chat + Voice) */}
      <Suspense fallback={null}>
        <UnifiedAssistant />
      </Suspense>

      {/* Opening Hours Widget */}
      <OpeningHoursWidget />

      {/* Footer */}
      <footer style={{ background: "#050505", borderTop: "1px solid rgba(200,169,81,0.12)" }}>
        {/* Big brand name — Owner-Wunsch: wie ein Werbebanner von links nach rechts
            sliden. Gleiche Technik wie die bestehende Marquee in CinematicSections.tsx
            (Framer Motion, Inhalt dupliziert für nahtlose Schleife), nur Richtung
            umgekehrt (dort rechts→links). Keine neue Animation-Library. Bei Reduced
            Motion (OS-Einstellung oder der manuelle "Animationen"-Schalter unten im
            Footer) steht der Schriftzug ohne Bewegung still statt endlos zu scrollen. */}
        <div className="overflow-hidden py-8" style={{ borderBottom: "1px solid rgba(200,169,81,0.07)" }}>
          {(() => {
            const bannerStyle = {
              fontFamily: '"Bebas Neue", "Arial Black", sans-serif',
              fontSize: "clamp(4rem, 14vw, 11rem)",
              color: "rgba(255,255,255,0.85)",
              letterSpacing: "0.1em",
              lineHeight: 1,
              userSelect: "none" as const,
            };
            const bannerText = "CALWER - KEBAP - HAUS -";
            if (reducedMotion) {
              return <div className="text-center" style={bannerStyle}>{bannerText}</div>;
            }
            return (
              <motion.div
                animate={{ x: ["-50%", "0%"] }}
                transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
                className="flex whitespace-nowrap"
                style={{ width: "max-content" }}
              >
                <span style={{ ...bannerStyle, paddingRight: "2vw" }}>{bannerText}</span>
                <span style={{ ...bannerStyle, paddingRight: "2vw" }}>{bannerText}</span>
              </motion.div>
            );
          })()}
        </div>

        <div className="container py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <p className="text-[9px] tracking-[0.4em] uppercase mb-3" style={{ color: "rgba(200,169,81,0.4)" }}>Kontakt</p>
              <div style={{ width: "24px", height: "1px", background: "#C8A951", marginBottom: "12px" }} />
              <p className="text-sm mb-1" style={{ color: "rgba(255,255,255,0.5)" }}>Inselgasse 3</p>
              <p className="text-sm mb-1" style={{ color: "rgba(255,255,255,0.5)" }}>75365 Calw</p>
              <a href="tel:+4970519275887" className="text-sm mt-2 mb-2 block" style={{ color: "#C8A951", textDecoration: "none" }}>+49 7051 927587</a>
              <a href="/ueber-uns" className="text-sm block" style={{ color: "rgba(255,255,255,0.35)", textDecoration: "none", transition: "color 0.2s" }}
                onMouseEnter={e => (e.currentTarget as HTMLAnchorElement).style.color = "#C8A951"}
                onMouseLeave={e => (e.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.35)"}
              >Über uns</a>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <p className="text-[9px] tracking-[0.4em] uppercase mb-3" style={{ color: "rgba(200,169,81,0.4)" }}>Öffnungszeiten</p>
              <div style={{ width: "24px", height: "1px", background: "#C8A951", marginBottom: "12px" }} />
              <p className="text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>Montag – Sonntag</p>
              <p className="text-sm font-medium" style={{ color: "#C8A951" }}>10:00 – 22:00 Uhr</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <p className="text-[9px] tracking-[0.4em] uppercase mb-3" style={{ color: "rgba(200,169,81,0.4)" }}>Rechtliches</p>
              <div style={{ width: "24px", height: "1px", background: "#C8A951", marginBottom: "12px" }} />
              <a href="/impressum" className="text-sm block mb-2" style={{ color: "rgba(255,255,255,0.35)", textDecoration: "none", transition: "color 0.2s" }}
                onMouseEnter={e => (e.currentTarget as HTMLAnchorElement).style.color = "#C8A951"}
                onMouseLeave={e => (e.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.35)"}
              >Impressum</a>
              <a href="/datenschutz" className="text-sm block mb-2" style={{ color: "rgba(255,255,255,0.35)", textDecoration: "none", transition: "color 0.2s" }}
                onMouseEnter={e => (e.currentTarget as HTMLAnchorElement).style.color = "#C8A951"}
                onMouseLeave={e => (e.currentTarget as HTMLAnchorElement).style.color = "rgba(255,255,255,0.35)"}
              >Datenschutz</a>
            </motion.div>
          </div>
          <div className="mt-8 pt-6 text-center" style={{ borderTop: "1px solid rgba(200,169,81,0.08)" }}>
            <button
              onClick={toggleMotion}
              className="mb-4 inline-flex items-center gap-2 text-[9px] tracking-[0.25em] uppercase transition-colors"
              style={{ color: "rgba(255,255,255,0.2)", background: "none", border: "none", cursor: "pointer" }}
              onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color = "rgba(200,169,81,0.6)"}
              onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.2)"}
              title={reducedMotion ? "Animationen aktivieren" : "Animationen reduzieren"}
            >
              <span style={{
                display: "inline-block", width: "20px", height: "10px",
                background: reducedMotion ? "rgba(255,255,255,0.1)" : "rgba(200,169,81,0.4)",
                borderRadius: "5px", position: "relative", transition: "background 0.3s",
              }}>
                <span style={{
                  position: "absolute", top: "2px", width: "6px", height: "6px",
                  background: reducedMotion ? "rgba(255,255,255,0.3)" : "#C8A951",
                  borderRadius: "50%", transition: "left 0.3s",
                  left: reducedMotion ? "2px" : "12px",
                }} />
              </span>
              {reducedMotion ? "Animationen aus" : "Animationen an"}
            </button>
            <p className="text-[9px] tracking-[0.3em] uppercase" style={{ color: "rgba(255,255,255,0.15)" }}>
              © 2025 Calwer Pizza & Kebap Haus · Inselgasse 3 · 75365 Calw
            </p>
          </div>
        </div>
      </footer>
      
      {/* Cart Sidebar */}
      <CartSidebar />

      {/* Cart fly-to animation */}
      <CartFlight />

      {/* Anmelde-Dialog — Luxury Dark */}
      <Dialog open={showLoginDialog} onOpenChange={setShowLoginDialog}>
        <DialogContent
          className="sm:max-w-md border-0 p-0 overflow-hidden"
          style={{ background: "#0a0a0a", border: "1px solid rgba(200,169,81,0.2)", borderRadius: 0 }}
        >
          <div className="p-6 sm:p-8">
            <DialogHeader className="mb-6">
              <div className="flex items-center gap-3 mb-4">
                <div style={{ width: "24px", height: "1px", background: "#C8A951" }} />
                <p className="text-[9px] tracking-[0.4em] uppercase" style={{ color: "rgba(200,169,81,0.6)" }}>Calwer Kebap Haus</p>
              </div>
              <DialogTitle style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "clamp(1.8rem, 4vw, 2.5rem)", color: "#C8A951", letterSpacing: "0.08em", fontWeight: 400 }}>
                Willkommen
              </DialogTitle>
              <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.35)", letterSpacing: "0.02em" }}>
                Einmalig speichern — Checkout wird automatisch ausgefüllt.
              </p>
            </DialogHeader>

            <div className="space-y-4">
              {[
                { id: 'dlgName', label: 'Name *', placeholder: 'Max Mustermann', type: 'text', field: 'customerName' as const },
                { id: 'dlgPhone', label: 'Telefon *', placeholder: '+49 176 12345678', type: 'tel', field: 'customerPhone' as const },
                { id: 'dlgEmail', label: 'E-Mail (optional)', placeholder: 'deine@email.de', type: 'email', field: 'customerEmail' as const },
              ].map(({ id, label, placeholder, type, field }) => (
                <div key={id}>
                  <label htmlFor={id} className="block text-[9px] tracking-[0.3em] uppercase mb-2" style={{ color: "rgba(200,169,81,0.5)" }}>{label}</label>
                  <input
                    id={id}
                    type={type}
                    placeholder={placeholder}
                    value={loginProfile[field]}
                    onChange={e => setLoginProfile(p => ({ ...p, [field]: e.target.value }))}
                    className="w-full bg-transparent text-sm outline-none px-0 py-2"
                    style={{
                      borderBottom: "1px solid rgba(200,169,81,0.2)",
                      color: "#fff",
                      fontFamily: '"Inter", sans-serif',
                      transition: "border-color 0.2s",
                    }}
                    onFocus={e => (e.target as HTMLInputElement).style.borderBottomColor = "#C8A951"}
                    onBlur={e => (e.target as HTMLInputElement).style.borderBottomColor = "rgba(200,169,81,0.2)"}
                  />
                </div>
              ))}

              <button
                className="w-full mt-6 py-3 text-xs tracking-[0.3em] uppercase font-black"
                style={{ background: "#C8A951", color: "#000", transition: "opacity 0.2s" }}
                onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.opacity = "0.85"}
                onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.opacity = "1"}
                onClick={() => {
                  if (!loginProfile.customerName.trim() || !loginProfile.customerPhone.trim()) {
                    toast.error('Bitte Name und Telefonnummer eingeben.');
                    return;
                  }
                  saveProfile(loginProfile);
                  setIsLoggedIn(true);
                  setShowLoginDialog(false);
                  toast.success(`Merhaba, ${loginProfile.customerName.split(' ')[0]}!`);
                }}
              >
                Speichern & Anmelden
              </button>

              <button
                type="button"
                className="w-full text-[9px] tracking-[0.25em] uppercase text-center pt-2"
                style={{ color: "rgba(255,255,255,0.2)", transition: "color 0.2s" }}
                onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color = "#C8A951"}
                onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.2)"}
                onClick={() => { setShowLoginDialog(false); setLocation('/mein-konto'); }}
              >
                Profil vervollständigen →
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
