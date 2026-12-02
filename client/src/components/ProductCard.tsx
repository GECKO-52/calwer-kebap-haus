import { useState, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { triggerCartFly } from '@/lib/cartFlight';
import { getProductImage } from '@/lib/productImages';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Minus, Star, Zap } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Checkbox } from './ui/checkbox';
import { MenuConfigDialog } from './MenuConfigDialog';
import { PizzaConfigDialog } from './PizzaConfigDialog';
import { CalzoneConfigDialog } from './CalzoneConfigDialog';
import { PideConfigDialog } from './PideConfigDialog';
import { SalatConfigDialog } from './SalatConfigDialog';
import { buildCartItemConfig, optionVariants, ConfiguratorValidationError } from '@shared/configurator';

interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  basePrice: number;
  imageUrl: string;
  hasVariants: boolean;
  variants: Array<{ name: string; price: number }> | null;
  isFeatured: boolean;
}

interface ProductCardProps {
  product: Product;
  index: number;
  onAddToCart: (product: Product, quantity: number, selectedExtras?: string[], selectedVariantIndex?: number) => void;
}

export function ProductCard({ product, index, onAddToCart }: ProductCardProps) {
  const [showDialog, setShowDialog] = useState(false);
  const [showMenuConfig, setShowMenuConfig] = useState(false);
  const [showPizzaConfig, setShowPizzaConfig] = useState(false);
  const [showCalzoneConfig, setShowCalzoneConfig] = useState(false);
  const [showPideConfig, setShowPideConfig] = useState(false);
  const [showSalatConfig, setShowSalatConfig] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(0);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [showPoints, setShowPoints] = useState(false);
  const [points, setPoints] = useState(0);

  const isMenu = product.slug.includes('menue-') || product.slug.includes('menu');

  const hasExtras = product.hasVariants && product.variants && product.variants.length > 0 && 
    product.variants.some(v => v.name.startsWith('ohne') || v.name.startsWith('mit'));

  const handleMenuConfigComplete = (config: any) => {
    const isPizzaMenu = product.name.toLowerCase().includes('pizza');
    const isMenu3 = product.name.toLowerCase().includes('menü 3');
    
    let menuExtras: string[];
    let extrasPrice = 0;
    
    // Helper function to extract price from extra text
    const extractPrice = (extraText: string): number => {
      const match = extraText.match(/\+(\d+),(\d+)/);
      if (match) {
        return parseInt(match[1]) * 100 + parseInt(match[2]);
      }
      return 0;
    };
    
    if (isPizzaMenu) {
      // Pizza menu formatting
      if (isMenu3) {
        // Menü 3: 1 Pizza + Extras + 1 Drink
        menuExtras = [
          `Pizza: ${config.pizza1.pizzaName}${config.pizza1.extras.length > 0 ? ' (' + config.pizza1.extras.join(', ') + ')' : ''}`,
          `Getränk: ${config.drink1}`
        ];
        // Calculate extras price for pizza 1
        extrasPrice = config.pizza1.extras.reduce((sum: number, extra: string) => {
          return sum + extractPrice(extra);
        }, 0);
      } else {
        // Menü 2: 2 Pizzas + Extras + 2 Drinks
        menuExtras = [
          `Pizza 1: ${config.pizza1.pizzaName}${config.pizza1.extras.length > 0 ? ' (' + config.pizza1.extras.join(', ') + ')' : ''}`,
          `Pizza 2: ${config.pizza2.pizzaName}${config.pizza2.extras.length > 0 ? ' (' + config.pizza2.extras.join(', ') + ')' : ''}`,
          `Getränk 1: ${config.drink1}`,
          `Getränk 2: ${config.drink2}`
        ];
        // Calculate extras price for both pizzas
        extrasPrice = config.pizza1.extras.reduce((sum: number, extra: string) => {
          return sum + extractPrice(extra);
        }, 0);
        extrasPrice += config.pizza2.extras.reduce((sum: number, extra: string) => {
          return sum + extractPrice(extra);
        }, 0);
      }
    } else {
      // Döner/Yufka menu formatting
      const itemName = product.name.toLowerCase().includes('yufka') ? 'Yufka' : 'Döner';
      const item1Parts = [config.item1.sauce || '', ...config.item1.extras].filter(Boolean);
      const item2Parts = [config.item2.sauce || '', ...config.item2.extras].filter(Boolean);
      menuExtras = [
        `${itemName} 1${item1Parts.length > 0 ? ': ' + item1Parts.join(', ') : ''}`,
        `${itemName} 2${item2Parts.length > 0 ? ': ' + item2Parts.join(', ') : ''}`,
        ...(config.pommesSauce && config.pommesSauce !== 'keine Sauce' ? [`Pommes: ${config.pommesSauce}`] : ['Pommes']),
        `Getränk: ${config.drink}`
      ];
      // Calculate extras price for döner/yufka (mit Käse, mit Schafskäse)
      extrasPrice = config.item1.extras.reduce((sum: number, extra: string) => {
        return sum + extractPrice(extra);
      }, 0);
      extrasPrice += config.item2.extras.reduce((sum: number, extra: string) => {
        return sum + extractPrice(extra);
      }, 0);
    }
    
    // Create a modified product with adjusted price
    const productWithExtrasPrice = {
      ...product,
      basePrice: product.basePrice + extrasPrice
    };
    
    onAddToCart(productWithExtrasPrice, 1, menuExtras, 0);
  };

  const handleAddToCart = () => {
    // PA-0 Cinematic Verification Fixes — Finding #1 (XP-Bug): getCurrentPrice() ist
    // bereits die geprüfte, korrekte Preisquelle (inkl. Extras, inkl. hasExtras-Guard
    // für Zutaten-Produkte wie Döner). Der frühere lokale Preis-Nachbau hier griff bei
    // solchen Produkten fälschlich auf variants[selectedVariant] zu — bei Zutaten-
    // Produkten ist variants[0] aber eine Zutat wie "ohne Zwiebeln" (Preis 0), nicht
    // die Produktgröße. Ergebnis war "+0 XP", obwohl die Karte korrekt "+9 XP" bewarb.
    // Invariante: niemals positive XP versprechen und dann 0 als Erfolg animieren —
    // daher kein showPoints bei earnedPoints <= 0.
    const earnedPoints = Math.floor(getCurrentPrice() / 100);
    if (earnedPoints > 0) {
      setPoints(earnedPoints);
      setShowPoints(true);
    }

    if (isMenu) {
      setShowMenuConfig(true);
    } else {
      // Create modified product with total price (base + extras)
      const productWithTotalPrice = {
        ...product,
        basePrice: getCurrentPrice()
      };
      onAddToCart(productWithTotalPrice, quantity, selectedExtras, selectedVariant);
    }
    
    setTimeout(() => {
      setShowPoints(false);
      setShowDialog(false);
      setQuantity(1);
      setSelectedExtras([]);
    }, 2000);
  };

  const toggleExtra = (extraName: string) => {
    setSelectedExtras(prev =>
      prev.includes(extraName)
        ? prev.filter(e => e !== extraName)
        : [...prev, extraName]
    );
  };

  const getCurrentPrice = () => {
    let price = product.hasVariants && product.variants?.[selectedVariant] && !hasExtras
      ? product.variants[selectedVariant].price
      : product.basePrice;
    
    // Add extras price
    const extrasPrice = selectedExtras.reduce((sum, extraName) => {
      const extra = product.variants?.find(v => v.name === extraName);
      return sum + (extra?.price || 0);
    }, 0);
    
    return price + extrasPrice;
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.04, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        whileHover={{ y: -8 }}
        className="overflow-hidden group relative"
        style={{
          background: "linear-gradient(145deg, #111111 0%, #0a0a0a 100%)",
          border: "1px solid rgba(200,169,81,0.12)",
          transition: "border-color 0.3s, box-shadow 0.4s",
        }}
        onMouseEnter={(e) => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderColor = "rgba(200,169,81,0.5)";
          el.style.boxShadow = "0 0 30px rgba(200,169,81,0.12), 0 16px 48px rgba(0,0,0,0.6)";
        }}
        onMouseLeave={(e) => {
          const el = e.currentTarget as HTMLDivElement;
          el.style.borderColor = "rgba(200,169,81,0.12)";
          el.style.boxShadow = "none";
        }}
      onClick={() => {
        if (isMenu) {
          setShowMenuConfig(true);
        } else if (product.slug.startsWith('pizza-') && product.hasVariants) {
          setShowPizzaConfig(true);
        } else if (product.slug.startsWith('calzone-') || product.slug === 'vegetarische-calzone') {
          setShowCalzoneConfig(true);
        } else if (product.slug.startsWith('pide-')) {
          setShowPideConfig(true);
        } else if (product.slug.includes('salat') || product.slug === 'hirtensalat') {
          setShowSalatConfig(true);
        } else {
          setShowDialog(true);
        }
      }}
      >
        {/* Premium Badge */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold tracking-[0.2em] uppercase"
          style={{ background: "rgba(200,169,81,0.12)", border: "1px solid rgba(200,169,81,0.35)", color: "#C8A951", backdropFilter: "blur(8px)" }}>
          <Star className="w-2.5 h-2.5 fill-current" />
          Premium
        </div>

        {/* Points Badge */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold tracking-[0.15em]"
          style={{ background: "rgba(0,0,0,0.7)", border: "1px solid rgba(255,255,255,0.08)", color: "rgba(200,169,81,0.8)", backdropFilter: "blur(8px)" }}>
          <Zap className="w-2.5 h-2.5 fill-current" />
          +{Math.floor(product.basePrice / 100)} XP
        </div>
        
        {product.imageUrl && (
          <div className="aspect-[4/3] overflow-hidden relative">
            <img
              src={getProductImage(product.slug, product.imageUrl)}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
              onError={(e) => { (e.target as HTMLImageElement).src = '/images/gemischter-salat.jpg'; }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          </div>
        )}
        
        <div className="p-5">
          <h3 className="font-bold mb-1 text-white leading-tight" style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: "clamp(1.1rem, 2vw, 1.4rem)", letterSpacing: "0.04em" }}>
            {product.name}
          </h3>
          {/* PA-0 Owner-Feedback #9: 0.38 auf Schwarz lag bei ~3,1:1 Kontrast, unter
              WCAG-AA (4,5:1) für diese Textgröße. 0.6 liegt bei ~7,3:1. */}
          <p className="text-xs mb-4 line-clamp-2" style={{ color: "rgba(255,255,255,0.6)", lineHeight: 1.5 }}>
            {product.description}
          </p>

          <div className="flex items-center justify-between gap-2">
            <span style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: "1.8rem", color: "#C8A951", letterSpacing: "0.02em", lineHeight: 1 }}>
              {(product.basePrice / 100).toFixed(2)} <span style={{ fontSize: "1rem", opacity: 0.7 }}>€</span>
            </span>
            <button
              className="flex items-center justify-center"
              style={{
                width: 38, height: 38, borderRadius: "50%",
                border: "1px solid rgba(200,169,81,0.5)",
                background: "transparent", color: "#C8A951",
                transition: "background 0.2s, border-color 0.2s",
                flexShrink: 0,
              }}
              onMouseEnter={(e) => { const b = e.currentTarget; b.style.background = "rgba(200,169,81,0.15)"; b.style.borderColor = "#C8A951"; }}
              onMouseLeave={(e) => { const b = e.currentTarget; b.style.background = "transparent"; b.style.borderColor = "rgba(200,169,81,0.5)"; }}
              onClick={(e) => {
                e.stopPropagation();
                if (isMenu) {
                  setShowMenuConfig(true);
                } else if (product.slug.startsWith('pizza-') && product.hasVariants) {
                  setShowPizzaConfig(true);
                } else if (product.slug.startsWith('calzone-') || product.slug === 'vegetarische-calzone') {
                  setShowCalzoneConfig(true);
                } else if (product.slug.startsWith('pide-')) {
                  setShowPideConfig(true);
                } else if (product.slug.startsWith('salat-')) {
                  setShowSalatConfig(true);
                } else {
                  setShowDialog(true);
                }
              }}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {product.hasVariants && !hasExtras && (
            // PA-0 Owner-Feedback #9: 0.45 auf Schwarz lag bei ~2,6:1, weit unter AA.
            // 0.8 liegt bei ~5,85:1.
            <div className="mt-2 text-[10px] tracking-[0.2em] uppercase" style={{ color: "rgba(200,169,81,0.8)" }}>
              ab {(product.basePrice / 100).toFixed(2)} €
            </div>
          )}
        </div>
      </motion.div>

      {/* Product Dialog — PA-0 Owner UX Direction #3: Configurator Visual Rebuild.
          Scoped gold re-theming via CSS-custom-property override auf DialogContent
          (statt globales --primary zu ändern, das sitebreit auf Admin/Legal/UI-
          Primitives wirkt) — dieselben Design Tokens (--primary/--ring), nur lokal
          auf Gold statt Grün umgebogen. Keine zweite Farbwelt, keine zweite
          Button/Checkbox-Implementierung. */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent
          closeLabel="Konfigurator schließen"
          className="max-w-lg max-h-[90vh] flex flex-col p-0 gap-0 border-[rgba(200,169,81,0.25)] bg-background overflow-hidden"
          style={{ "--primary": "#C8A951", "--primary-foreground": "#1a1208", "--ring": "#C8A951" } as CSSProperties}
        >
          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto">
            {product.imageUrl && (
              <div className="aspect-video overflow-hidden">
                <img
                  src={getProductImage(product.slug, product.imageUrl)}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = '/images/gemischter-salat.jpg'; }}
                />
              </div>
            )}

            <div className="p-6 space-y-6">
              <DialogHeader className="space-y-1">
                <DialogTitle className="text-2xl font-bold text-primary">
                  {product.name}
                </DialogTitle>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {product.description}
                </p>
                <p className="text-primary font-black text-xl pt-1">
                  {(product.basePrice / 100).toFixed(2)} €
                </p>
              </DialogHeader>

              {/* Größenauswahl (für Pizza) */}
              {product.hasVariants && !hasExtras && product.variants && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Größe wählen</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {product.variants.map((variant, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedVariant(idx)}
                        className={`p-4 rounded-xl border-2 transition-all ${
                          selectedVariant === idx
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <div className="font-bold text-lg">{variant.name}</div>
                        <div className="text-primary font-black text-xl mt-1">
                          {(variant.price / 100).toFixed(2)} €
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Extras-Auswahl (für Döner, Falafel etc.) — PA-0 Owner UX Direction #9:
                  Zutaten-Mentalmodell bleibt ein reiner Darstellungs-Adapter über dem
                  unveränderten Removal-Modifier-Contract (product.variants-Einträge wie
                  "ohne Zwiebeln"). Zutat erscheint default-✓ (vorhanden); Abwählen
                  entfernt den Haken UND fügt denselben "ohne X"-String wie bisher zu
                  selectedExtras hinzu — identische Daten an onAddToCart, nur die
                  Checkbox-Darstellung ist invertiert. */}
              {hasExtras && product.variants && (() => {
                const removeOptions = product.variants!.filter(v => v.name.startsWith('ohne'));
                const addOptions = product.variants!.filter(v => v.name.startsWith('mit'));
                const sauceOptions = product.variants!.filter(v =>
                  !v.name.startsWith('ohne') && !v.name.startsWith('mit')
                );
                return (
                  <div className="space-y-5">
                    {removeOptions.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Zutaten</h4>
                        <div className="space-y-2">
                          {removeOptions.map((extra, idx) => {
                            const isPresent = !selectedExtras.includes(extra.name);
                            return (
                              <label key={`remove-${idx}`} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-primary/50 cursor-pointer transition-all">
                                <Checkbox checked={isPresent} onCheckedChange={() => toggleExtra(extra.name)} />
                                <span className="flex-1">{extra.name.replace(/^ohne /, '')}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {addOptions.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Extras</h4>
                        <div className="space-y-2">
                          {addOptions.map((extra, idx) => (
                            <label key={`add-${idx}`} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-primary/50 cursor-pointer transition-all">
                              <Checkbox checked={selectedExtras.includes(extra.name)} onCheckedChange={() => toggleExtra(extra.name)} />
                              <span className="flex-1">{extra.name}</span>
                              {extra.price > 0 && (
                                <span className="text-primary font-bold">+{(extra.price / 100).toFixed(2)} €</span>
                              )}
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    {sauceOptions.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Sauce</h4>
                        <div className="space-y-2">
                          {sauceOptions.map((extra, idx) => (
                            <label key={`sauce-${idx}`} className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-primary/50 cursor-pointer transition-all">
                              <Checkbox checked={selectedExtras.includes(extra.name)} onCheckedChange={() => toggleExtra(extra.name)} />
                              <span className="flex-1">{extra.name}</span>
                              {extra.price > 0 && (
                                <span className="text-primary font-bold">+{(extra.price / 100).toFixed(2)} €</span>
                              )}
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Points Badge — PA-0 Cinematic Verification Fixes — Finding #2: stand
                vorher als fixed inset-0 Vollbild-Overlay mit backdrop-blur und
                konkurrierte so mit dem noch offenen Dialog und dem Warenkorb-Toast
                um Aufmerksamkeit. Jetzt eine kleine, nicht-blockierende Ecken-Badge
                (gleiche AnimatePresence/motion-Primitive, keine neue Animation) —
                der Warenkorb-Toast aus Menu.tsx bleibt die eindeutige primäre
                Bestätigung, XP erscheint nur sekundär. */}
            <AnimatePresence>
              {showPoints && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 10 }}
                  className="fixed bottom-24 right-4 sm:right-6 pointer-events-none z-40"
                >
                  <div className="flex items-center gap-2 bg-accent/95 text-accent-foreground px-4 py-2 rounded-full shadow-xl">
                    <Zap className="w-4 h-4 fill-current" />
                    <span className="text-sm font-bold">+{points} XP</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* PA-0 Owner UX Direction #11: sticky Bottom-Action — Menge + Gesamtpreis +
              Warenkorb-Button bleiben auf Mobile ohne Scrollsuche erreichbar. */}
          <div
            className="flex-shrink-0 border-t border-[rgba(200,169,81,0.2)] bg-background/95 backdrop-blur-sm px-6 pt-4 flex items-center justify-between gap-4"
            style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
          >
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
                aria-label="Menge verringern"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="text-lg font-bold w-8 text-center">{quantity}</span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setQuantity(quantity + 1)}
                aria-label="Menge erhöhen"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <Button
              size="lg"
              className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground text-base px-6"
              onClick={(e) => {
                triggerCartFly(e.clientX, e.clientY, getProductImage(product.slug, product.imageUrl));
                handleAddToCart();
              }}
            >
              {((getCurrentPrice() * quantity) / 100).toFixed(2)} € · In den Warenkorb
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Menu Configuration Dialog */}
      <MenuConfigDialog
        open={showMenuConfig}
        onClose={() => setShowMenuConfig(false)}
        onComplete={handleMenuConfigComplete}
        menuName={product.name}
      />

      {/* Pizza Configuration Dialog */}
      {product.hasVariants && product.variants && (
        <PizzaConfigDialog
          open={showPizzaConfig}
          onOpenChange={setShowPizzaConfig}
          pizzaName={product.name}
          sizes={product.variants.map(v => ({ name: v.name, price: v.price }))}
          onComplete={(config) => {
            // Extract price from extras
            const extractPrice = (extraText: string): number => {
              const match = extraText.match(/\+(\d+),(\d+)/);
              if (match) {
                return parseInt(match[1]) * 100 + parseInt(match[2]);
              }
              return 0;
            };
            
            // Calculate extras price
            const extrasPrice = config.extras.reduce((sum, extra) => {
              return sum + extractPrice(extra);
            }, 0);
            
            // Total price = size price + extras price
            const totalPrice = config.sizePrice + extrasPrice;
            
            // Größe kommt aus variants-Array, nicht in extras schmuggeln
            const sizeIndex = product.variants?.findIndex(v => v.name === config.size) ?? 0;

            // Extras enthalten NUR echte Sonderwünsche (ohne Zwiebeln, mit Käse, etc.)
            const productWithPrice = {
              ...product,
              basePrice: totalPrice
            };

            onAddToCart(productWithPrice, 1, config.extras, sizeIndex);
            setShowPizzaConfig(false);
          }}
        />
      )}

      {/* Calzone Configuration Dialog — Slice 1 Phase C: Preis/Formatierung kommen
          jetzt aus der shared Configurator Engine statt aus einer lokalen Regex, die
          den Preis wieder aus dem Anzeigetext herauslesen musste. */}
      <CalzoneConfigDialog
        open={showCalzoneConfig}
        onOpenChange={setShowCalzoneConfig}
        calzoneName={product.name}
        basePrice={product.basePrice}
        extras={optionVariants(product)}
        onComplete={(config) => {
          try {
            const cfg = buildCartItemConfig(product, { variant: null, extras: config.extras, quantity: 1 });
            onAddToCart({ ...product, basePrice: cfg.unitPrice }, 1, cfg.extras, 0);
          } catch (err) {
            if (err instanceof ConfiguratorValidationError) {
              toast.error('Eines der gewählten Extras ist nicht mehr verfügbar. Bitte erneut auswählen.');
            } else {
              throw err;
            }
          }
          setShowCalzoneConfig(false);
        }}
      />

      {/* Pide Configuration Dialog — Slice 1 Phase C, gleiche Engine wie Calzone. */}
      <PideConfigDialog
        open={showPideConfig}
        onOpenChange={setShowPideConfig}
        pideName={product.name}
        basePrice={product.basePrice}
        extras={optionVariants(product)}
        onComplete={(config) => {
          try {
            const cfg = buildCartItemConfig(product, { variant: null, extras: config.extras, quantity: 1 });
            onAddToCart({ ...product, basePrice: cfg.unitPrice }, 1, cfg.extras, 0);
          } catch (err) {
            if (err instanceof ConfiguratorValidationError) {
              toast.error('Eines der gewählten Extras ist nicht mehr verfügbar. Bitte erneut auswählen.');
            } else {
              throw err;
            }
          }
          setShowPideConfig(false);
        }}
      />

      {/* Salat Configuration Dialog */}
      <SalatConfigDialog
        open={showSalatConfig}
        onOpenChange={setShowSalatConfig}
        salatName={product.name}
        onComplete={(config) => {
          // Dressing wird als Extra angezeigt
          const extrasDisplay = [config.dressing];
          
          // Preis bleibt gleich - Dressing ist inklusive
          onAddToCart(product, 1, extrasDisplay, 0);
          setShowSalatConfig(false);
        }}
      />
    </>
  );
}
