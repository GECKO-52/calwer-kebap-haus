import { useState, useEffect } from 'react';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card } from '@/components/ui/card';
import { useCreateOrder } from '@/hooks/useOrders';
import { toast } from 'sonner';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { CreditCard, Wallet, ArrowLeft, CheckCircle2, MapPin, Info, Bike, ShoppingBag, Clock, Sparkles, AlertTriangle } from 'lucide-react';
import { isOpen, getNextOpenInfo, getTodayHours } from '@/lib/openingHours';
import { BUSINESS, getDeliveryFee } from '@shared/business';
import { loadProfile } from './MeinKonto';

export default function Checkout() {
  // Slice 1, Phase E: orderType kommt jetzt aus demselben CartContext, den Menu.tsx
  // schreibt — vorher hatte Checkout hier einen eigenen, unabhängigen State, der die
  // Auswahl aus Menu.tsx nicht übernahm.
  const { items, getTotalPrice, clearCart, orderType, setOrderType } = useCart();
  const [, setLocation] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [trackingToken, setTrackingToken] = useState('');
  const [postOrderEmail, setPostOrderEmail] = useState('');
  const [postOrderEmailSaved, setPostOrderEmailSaved] = useState(false);

  const [requestedTime, setRequestedTime] = useState<'asap' | 'scheduled'>('asap');
  const [scheduledTime, setScheduledTime] = useState('');

  const [formData, setFormData] = useState(() => {
    const saved = loadProfile();
    return {
      customerName: saved?.customerName ?? '',
      customerEmail: saved?.customerEmail ?? '',
      customerPhone: saved?.customerPhone ?? '',
      deliveryStreet: saved?.deliveryStreet ?? '',
      deliveryHouseNumber: saved?.deliveryHouseNumber ?? '',
      deliveryFloor: saved?.deliveryFloor ?? '',
      deliveryPostalCode: saved?.deliveryPostalCode || '75365',
      deliveryCity: saved?.deliveryCity || 'Calw',
      deliveryNotes: '',
      paymentMethod: 'cash' as 'cash' | 'paypal',
    };
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tierDiscount, setTierDiscount] = useState<{ percent: number; label: string }>({ percent: 0, label: '' });
  const restaurantOpen = isOpen();

  // Zero-Click: Auto-fetch tier discount when phone number is entered
  useEffect(() => {
    const phone = formData.customerPhone;
    if (!phone || phone.length < 6) {
      setTierDiscount({ percent: 0, label: '' });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const hashRes = await fetch(`/api/gamification/hash-phone/${encodeURIComponent(phone)}`);
        if (!hashRes.ok) return;
        const { phoneHash } = await hashRes.json();
        const discountRes = await fetch(`/api/gamification/discount/${phoneHash}`);
        if (!discountRes.ok) return;
        const discount = await discountRes.json();
        if (discount.percent > 0 && discount.percent !== tierDiscount.percent) {
          setTierDiscount(discount);
          toast.success(`🎉 ${discount.label} automatisch angewandt!`, { duration: 4000 });
        } else if (discount.percent === 0) {
          setTierDiscount({ percent: 0, label: '' });
        }
      } catch {
        // gamification not available
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [formData.customerPhone]);

  const createOrderMutation = useCreateOrder();

  const validateField = (name: string, value: string): string => {
    switch (name) {
      case 'customerName':
        return value.trim() ? '' : 'Name ist erforderlich';
      case 'customerPhone':
        if (!value.trim()) return 'Telefonnummer ist erforderlich';
        return /^\+?[\d\s-()]+$/.test(value) ? '' : 'Ungültige Telefonnummer';
      case 'customerEmail':
        if (!value.trim()) return '';
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Ungültige E-Mail-Adresse';
      case 'deliveryStreet':
        if (orderType === 'pickup') return '';
        return value.trim() ? '' : 'Straße ist erforderlich';
      case 'deliveryHouseNumber':
        if (orderType === 'pickup') return '';
        return value.trim() ? '' : 'Hausnummer ist erforderlich';
      case 'deliveryPostalCode':
        if (orderType === 'pickup') return '';
        if (!value.trim()) return 'PLZ ist erforderlich';
        if (!/^\d{5}$/.test(value.trim())) return 'Ungültige PLZ (5 Ziffern)';
        if (value.trim() !== '75365') return 'Wir liefern nur in 75365 Calw';
        return '';
      case 'deliveryCity':
        if (orderType === 'pickup') return '';
        return value.trim() ? '' : 'Stadt ist erforderlich';
      default:
        return '';
    }
  };

  const handleFieldBlur = (name: string, value: string) => {
    const error = validateField(name, value);
    setErrors(prev => ({ ...prev, [name]: error }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.customerName.trim()) newErrors.customerName = 'Name ist erforderlich';

    if (!formData.customerPhone.trim()) {
      newErrors.customerPhone = 'Telefonnummer ist erforderlich';
    } else if (!/^\+?[\d\s-()]+$/.test(formData.customerPhone)) {
      newErrors.customerPhone = 'Ungültige Telefonnummer';
    }

    if (formData.customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.customerEmail)) {
      newErrors.customerEmail = 'Ungültige E-Mail-Adresse';
    }

    if (orderType === 'delivery') {
      if (!formData.deliveryStreet.trim()) newErrors.deliveryStreet = 'Straße ist erforderlich';
      if (!formData.deliveryHouseNumber.trim()) newErrors.deliveryHouseNumber = 'Hausnummer ist erforderlich';
      if (!formData.deliveryPostalCode.trim()) {
        newErrors.deliveryPostalCode = 'Postleitzahl ist erforderlich';
      } else if (!/^\d{5}$/.test(formData.deliveryPostalCode.trim())) {
        newErrors.deliveryPostalCode = 'Ungültige PLZ (5 Ziffern)';
      } else if (formData.deliveryPostalCode.trim() !== '75365') {
        newErrors.deliveryPostalCode = 'Wir liefern nur innerhalb von 75365 Calw';
      }
      if (!formData.deliveryCity.trim()) newErrors.deliveryCity = 'Stadt ist erforderlich';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Bitte füllen Sie alle erforderlichen Felder aus');
      return;
    }

    if (items.length === 0) {
      toast.error('Ihr Warenkorb ist leer');
      return;
    }

    if (orderType === 'delivery') {
      if (getTotalPrice() < BUSINESS.MIN_ORDER_CENTS) {
        toast.error(`Mindestbestellwert für Lieferung: ${BUSINESS.MIN_ORDER_DISPLAY} (aktuell: ${(getTotalPrice() / 100).toFixed(2)} €)`);
        return;
      }
    }

    if (requestedTime === 'scheduled' && !scheduledTime) {
      toast.error(`Bitte ${orderType === 'delivery' ? 'Lieferzeit' : 'Abholzeit'} angeben`);
      return;
    }

    if (!restaurantOpen) {
      toast.error(`Wir sind gerade geschlossen. Öffnungszeiten heute: ${getTodayHours()}. ${getNextOpenInfo()}.`);
      return;
    }

    setIsSubmitting(true);

    const orderItems = items.map(item => ({
      productId: item.id,
      productName: item.name,
      quantity: item.quantity,
      priceAtOrder: item.price,
      variant: item.variant || null,
      extras: item.extras || undefined,
    }));

    const timePrefix = requestedTime === 'scheduled' && scheduledTime
      ? `Wunschzeit (${orderType === 'delivery' ? 'Lieferung' : 'Abholung'}): ${scheduledTime}`
      : '';
    const mergedNotes = [timePrefix, formData.deliveryNotes].filter(Boolean).join(' | ');

    const subtotal = getTotalPrice();
    const fee = orderType === 'delivery' ? getDeliveryFee(subtotal) : 0;

    createOrderMutation.mutate(
      {
        ...formData,
        // P0 Order Creation Blocker (2026-11-15): orderType kommt seit Slice 1 Phase E
        // aus CartContext statt aus formData (siehe Kommentar oben), wurde hier aber nie
        // in den Request aufgenommen. Server-Schema defaultet ein fehlendes orderType
        // auf 'delivery' und verlangt dann deliveryStreet/-HouseNumber als Pflichtfeld —
        // bei Abholung lässt die UI diese Felder aber bewusst leer. Jede Abholbestellung
        // scheiterte dadurch deterministisch mit 400 INVALID_INPUT.
        orderType,
        deliveryNotes: mergedNotes,
        items: orderItems,
        totalAmount: subtotal,
        deliveryFee: fee,
      },
      {
        onSuccess: (data) => {
          setOrderNumber(data.orderNumber);
          setTrackingToken(data.trackingToken);
          setOrderComplete(true);
          try {
            localStorage.setItem('calwer_last_order', JSON.stringify(
              items.map(i => ({ id: i.id, name: i.name, price: i.price, imageUrl: i.imageUrl, variant: i.variant, extras: i.extras }))
            ));
          } catch { /* ignore */ }
          clearCart();
          // Nur noch phoneHash für die eigene Statusanzeige merken (XpBadge in Menu) —
          // XP selbst vergibt ausschließlich der Server bei Zustellung (P0-4,
          // server/loyalty.ts), nie der Client direkt nach dem Platzieren.
          fetch(`/api/gamification/hash-phone/${encodeURIComponent(formData.customerPhone)}`)
            .then((r) => (r.ok ? r.json() : Promise.reject()))
            .then(({ phoneHash }) => {
              localStorage.setItem('calwer-phone-hash', phoneHash);
            })
            .catch(() => { /* gamification optional */ });
          toast.success('Bestellung erfolgreich aufgegeben!');
        },
        onError: (error: unknown) => {
          // P0 Order Creation Blocker: useCreateOrder() liefert jetzt die sichere
          // Server-Validierungsnachricht in error.message (z.B. "Mindestbestellwert
          // für Lieferung nicht erreicht."), statt immer denselben generischen Satz zu
          // zeigen. Fällt nur auf den generischen Text zurück, wenn der Server (noch)
          // keine spezifische Nachricht lieferte (z.B. Netzwerkfehler).
          const message = error instanceof Error && error.message
            ? error.message
            : 'Bestellung konnte nicht aufgegeben werden. Bitte versuche es erneut oder ruf uns an: +49 7051 927587';
          toast.error(message);
          setIsSubmitting(false);
        },
      }
    );
  };

  if (items.length === 0 && !orderComplete) {
    return (
      <div style={{ minHeight: '100vh', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div style={{ textAlign: 'center', maxWidth: 400 }}>
          <div style={{ width: 64, height: 64, border: '1px solid rgba(200,169,81,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 2rem' }}>
            <ShoppingBag style={{ color: '#C8A951', width: 28, height: 28 }} />
          </div>
          <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '2rem', color: '#fff', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>WARENKORB LEER</p>
          <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: '2rem', fontSize: '0.9rem' }}>Produkte hinzufügen um eine Bestellung aufzugeben.</p>
          <button onClick={() => setLocation('/menu')} style={{ background: '#C8A951', color: '#000', border: 'none', padding: '0.75rem 2rem', fontFamily: '"Bebas Neue", sans-serif', fontSize: '1rem', letterSpacing: '0.15em', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <ArrowLeft style={{ width: 16, height: 16 }} />
            ZURÜCK ZUM MENÜ
          </button>
        </div>
      </div>
    );
  }

  if (orderComplete) {
    return (
      <div style={{ minHeight: '100vh', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5 }} style={{ maxWidth: 440, width: '100%', textAlign: 'center' }}>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring' }} style={{ marginBottom: '2rem' }}>
            <CheckCircle2 style={{ color: '#C8A951', width: 72, height: 72, margin: '0 auto', filter: 'drop-shadow(0 0 20px rgba(200,169,81,0.4))' }} />
          </motion.div>
          <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '2.5rem', color: '#C8A951', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>BESTELLUNG AUFGEGEBEN</p>
          <p style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '0.5rem' }}>
            Bestellnummer: <span style={{ color: '#C8A951', fontWeight: 700 }}>{orderNumber}</span>
          </p>
          <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.875rem', marginBottom: '2rem' }}>
            {orderType === 'pickup' ? 'In ca. 20 Minuten abholbereit.' : 'Lieferung in 30–45 Minuten.'}{' '}
            {formData.customerEmail ? 'Bestätigung per E-Mail gesendet.' : 'Fragen: +49 7051 927587'}
          </p>

          {!formData.customerEmail && !postOrderEmailSaved && (
            <div style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem', border: '1px solid rgba(200,169,81,0.2)', background: 'rgba(200,169,81,0.04)', textAlign: 'left' }}>
              <p style={{ color: '#C8A951', fontSize: '0.8rem', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Nächstes Mal schneller?</p>
              <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>E-Mail für Bestellbestätigung und Stammkunden-Erinnerungen.</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="email" placeholder="deine@email.de" value={postOrderEmail} onChange={(e) => setPostOrderEmail(e.target.value)}
                  style={{ flex: 1, background: 'transparent', border: 'none', borderBottom: '1px solid rgba(200,169,81,0.3)', color: '#fff', padding: '0.4rem 0', fontSize: '0.875rem', outline: 'none' }} />
                <button onClick={() => { if (postOrderEmail) { try { localStorage.setItem('calwer_saved_email', postOrderEmail); } catch { /**/ } setPostOrderEmailSaved(true); toast.success('E-Mail gespeichert!'); } }}
                  style={{ background: 'transparent', border: '1px solid rgba(200,169,81,0.4)', color: '#C8A951', padding: '0.4rem 1rem', fontSize: '0.8rem', letterSpacing: '0.1em', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  SPEICHERN
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button onClick={() => setLocation(`/bestellung/${encodeURIComponent(trackingToken)}`)}
              style={{ background: '#C8A951', color: '#000', border: 'none', padding: '1rem', fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.1rem', letterSpacing: '0.15em', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Clock style={{ width: 18, height: 18 }} />
              BESTELLUNG VERFOLGEN
            </button>
            <button onClick={() => setLocation('/menu')}
              style={{ background: 'transparent', color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.1)', padding: '0.875rem', fontSize: '0.875rem', letterSpacing: '0.1em', cursor: 'pointer' }}>
              Zurück zum Menü
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const GOLD = '#C8A951';
  const cardStyle: React.CSSProperties = { background: '#111111', border: '1px solid rgba(200,169,81,0.12)', padding: '1.5rem', marginBottom: 0 };
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: '0.7rem', letterSpacing: '0.2em', textTransform: 'uppercase' as const, color: 'rgba(200,169,81,0.5)', marginBottom: '0.4rem', fontFamily: 'monospace' };
  const inputStyle: React.CSSProperties = { width: '100%', background: 'transparent', border: 'none', borderBottom: '1px solid rgba(200,169,81,0.25)', color: '#fff', padding: '0.4rem 0', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' as const };
  const inputErrStyle: React.CSSProperties = { ...inputStyle, borderBottom: '1px solid rgba(255,80,80,0.7)' };

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', paddingTop: '3rem', paddingBottom: '4rem', paddingLeft: '1rem', paddingRight: '1rem' }}>
      <div style={{ maxWidth: 1152, margin: '0 auto' }}>
        <button onClick={() => setLocation('/menu')} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.4)', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: '2rem', fontSize: '0.85rem', letterSpacing: '0.1em' }}>
          <ArrowLeft style={{ width: 16, height: 16 }} />
          Zurück zum Menü
        </button>

        {!restaurantOpen && (
          <div style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem', border: '1px solid rgba(200,169,81,0.3)', background: 'rgba(200,169,81,0.06)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <AlertTriangle style={{ color: GOLD, width: 18, height: 18, flexShrink: 0, marginTop: 2 }} />
            <div>
              <p style={{ color: GOLD, fontWeight: 600, marginBottom: 4 }}>Wir sind gerade geschlossen</p>
              <p style={{ color: 'rgba(200,169,81,0.7)', fontSize: '0.85rem' }}>Heute: {getTodayHours()} · {getNextOpenInfo()}</p>
              <p style={{ color: 'rgba(200,169,81,0.5)', fontSize: '0.8rem', marginTop: 4 }}>Du kannst vorbestellen — wir bearbeiten ab Öffnung.</p>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2rem' }}>
          <div>
            <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '3.5rem', color: GOLD, letterSpacing: '0.1em', marginBottom: '1.5rem', lineHeight: 1 }}>KASSE</p>

            {/* Order Type Toggle */}
            <div role="radiogroup" aria-label="Lieferung oder Abholung" style={{ display: 'flex', gap: 4, marginBottom: '1.5rem', background: '#111', border: '1px solid rgba(200,169,81,0.12)', padding: 4 }}>
              <button type="button" role="radio" aria-checked={orderType === 'delivery'} onClick={() => setOrderType('delivery')} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0.75rem', border: 'none', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, transition: 'all 0.2s', ...(orderType === 'delivery' ? { background: GOLD, color: '#000' } : { background: 'transparent', color: 'rgba(255,255,255,0.4)' }) }}>
                <Bike style={{ width: 16, height: 16 }} />
                Lieferung
              </button>
              <button type="button" role="radio" aria-checked={orderType === 'pickup'} onClick={() => setOrderType('pickup')} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0.75rem', border: 'none', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, transition: 'all 0.2s', ...(orderType === 'pickup' ? { background: GOLD, color: '#000' } : { background: 'transparent', color: 'rgba(255,255,255,0.4)' }) }}>
                <ShoppingBag style={{ width: 16, height: 16 }} />
                Selbst abholen
              </button>
            </div>

            {/* Info Banner */}
            <div style={{ display: 'flex', gap: 8, marginBottom: '1.5rem', flexWrap: 'wrap' as const }}>
              <div style={{ flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', gap: 8, padding: '0.5rem 0.75rem', border: '1px solid rgba(200,169,81,0.2)', background: 'rgba(200,169,81,0.04)', fontSize: '0.8rem', color: GOLD }}>
                <MapPin style={{ width: 14, height: 14, flexShrink: 0 }} />
                {orderType === 'delivery' ? <>Lieferung nur in <strong>75365 Calw</strong></> : <>Abholung: <strong>{BUSINESS.ADDRESS}</strong></>}
              </div>
              <div style={{ flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', gap: 8, padding: '0.5rem 0.75rem', border: '1px solid rgba(200,169,81,0.2)', background: 'rgba(200,169,81,0.04)', fontSize: '0.8rem', color: GOLD }}>
                <Info style={{ width: 14, height: 14, flexShrink: 0 }} />
                {orderType === 'delivery' ? <>MBW: <strong>{BUSINESS.MIN_ORDER_DISPLAY}</strong></> : 'Kein Mindestbestellwert'}
              </div>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Contact Information */}
              <div style={cardStyle}>
                <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.3rem', color: '#fff', letterSpacing: '0.1em', marginBottom: '1.25rem', borderBottom: '1px solid rgba(200,169,81,0.1)', paddingBottom: '0.75rem' }}>KONTAKT</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div>
                    <label style={labelStyle}>Name *</label>
                    <input id="customerName" placeholder="Max Mustermann" value={formData.customerName}
                      onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                      onBlur={(e) => handleFieldBlur('customerName', e.target.value)}
                      style={errors.customerName ? inputErrStyle : inputStyle} />
                    {errors.customerName && <p style={{ color: 'rgba(255,80,80,0.8)', fontSize: '0.75rem', marginTop: 4 }}>{errors.customerName}</p>}
                  </div>
                  <div>
                    <label style={labelStyle}>Telefonnummer *</label>
                    <input id="customerPhone" type="tel" inputMode="tel" placeholder="+49 7051 ..." value={formData.customerPhone}
                      onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                      onBlur={(e) => handleFieldBlur('customerPhone', e.target.value)}
                      style={errors.customerPhone ? inputErrStyle : inputStyle} />
                    <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.75rem', marginTop: 4 }}>🔒 Nur für Rückfragen – keine Werbung.</p>
                    {errors.customerPhone && <p style={{ color: 'rgba(255,80,80,0.8)', fontSize: '0.75rem', marginTop: 4 }}>{errors.customerPhone}</p>}
                  </div>
                  <div>
                    <label style={labelStyle}>E-Mail <span style={{ opacity: 0.5 }}>(optional)</span></label>
                    <input id="customerEmail" type="email" placeholder="deine@email.de" value={formData.customerEmail}
                      onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                      onBlur={(e) => handleFieldBlur('customerEmail', e.target.value)}
                      style={errors.customerEmail ? inputErrStyle : inputStyle} />
                    {errors.customerEmail && <p style={{ color: 'rgba(255,80,80,0.8)', fontSize: '0.75rem', marginTop: 4 }}>{errors.customerEmail}</p>}
                  </div>
                </div>
              </div>

              {/* Delivery Address */}
              {orderType === 'delivery' && (
              <div style={cardStyle}>
                <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.3rem', color: '#fff', letterSpacing: '0.1em', marginBottom: '1.25rem', borderBottom: '1px solid rgba(200,169,81,0.1)', paddingBottom: '0.75rem' }}>LIEFERADRESSE</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
                    <div>
                      <label style={labelStyle}>Straße *</label>
                      <input placeholder="Musterstraße" value={formData.deliveryStreet}
                        onChange={(e) => setFormData({ ...formData, deliveryStreet: e.target.value })}
                        onBlur={(e) => handleFieldBlur('deliveryStreet', e.target.value)}
                        style={errors.deliveryStreet ? inputErrStyle : inputStyle} />
                      {errors.deliveryStreet && <p style={{ color: 'rgba(255,80,80,0.8)', fontSize: '0.75rem', marginTop: 4 }}>{errors.deliveryStreet}</p>}
                    </div>
                    <div>
                      <label style={labelStyle}>Nr. *</label>
                      <input placeholder="1a" value={formData.deliveryHouseNumber}
                        onChange={(e) => setFormData({ ...formData, deliveryHouseNumber: e.target.value })}
                        onBlur={(e) => handleFieldBlur('deliveryHouseNumber', e.target.value)}
                        style={errors.deliveryHouseNumber ? inputErrStyle : inputStyle} />
                      {errors.deliveryHouseNumber && <p style={{ color: 'rgba(255,80,80,0.8)', fontSize: '0.75rem', marginTop: 4 }}>{errors.deliveryHouseNumber}</p>}
                    </div>
                  </div>
                  <div>
                    <label style={labelStyle}>Etage / Wohnung (optional)</label>
                    <input placeholder="z.B. 2. OG, Wohnung 5" value={formData.deliveryFloor}
                      onChange={(e) => setFormData({ ...formData, deliveryFloor: e.target.value })} style={inputStyle} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div>
                      <label style={labelStyle}>PLZ *</label>
                      <input inputMode="numeric" maxLength={5} value={formData.deliveryPostalCode}
                        onChange={(e) => setFormData({ ...formData, deliveryPostalCode: e.target.value })}
                        onBlur={(e) => handleFieldBlur('deliveryPostalCode', e.target.value)}
                        style={errors.deliveryPostalCode ? inputErrStyle : inputStyle} />
                      {errors.deliveryPostalCode && <p style={{ color: 'rgba(255,80,80,0.8)', fontSize: '0.75rem', marginTop: 4 }}>{errors.deliveryPostalCode}</p>}
                    </div>
                    <div>
                      <label style={labelStyle}>Stadt *</label>
                      <input value={formData.deliveryCity}
                        onChange={(e) => setFormData({ ...formData, deliveryCity: e.target.value })}
                        onBlur={(e) => handleFieldBlur('deliveryCity', e.target.value)}
                        style={errors.deliveryCity ? inputErrStyle : inputStyle} />
                      {errors.deliveryCity && <p style={{ color: 'rgba(255,80,80,0.8)', fontSize: '0.75rem', marginTop: 4 }}>{errors.deliveryCity}</p>}
                    </div>
                  </div>
                  <div>
                    <label style={labelStyle}>Lieferhinweise (optional)</label>
                    <input placeholder="z.B. Klingel defekt, bitte anrufen" value={formData.deliveryNotes}
                      onChange={(e) => setFormData({ ...formData, deliveryNotes: e.target.value })} style={inputStyle} />
                  </div>
                </div>
              </div>
              )}

              {/* Payment Method */}
              <div style={cardStyle}>
                <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.3rem', color: '#fff', letterSpacing: '0.1em', marginBottom: '1.25rem', borderBottom: '1px solid rgba(200,169,81,0.1)', paddingBottom: '0.75rem' }}>ZAHLUNG</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label htmlFor="cash" onClick={() => setFormData({ ...formData, paymentMethod: 'cash' })}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '1rem', border: `1px solid ${formData.paymentMethod === 'cash' ? 'rgba(200,169,81,0.4)' : 'rgba(200,169,81,0.1)'}`, cursor: 'pointer', background: formData.paymentMethod === 'cash' ? 'rgba(200,169,81,0.06)' : 'transparent', transition: 'all 0.2s' }}>
                    <input type="radio" id="cash" name="paymentMethod" value="cash" checked={formData.paymentMethod === 'cash'} onChange={() => setFormData({ ...formData, paymentMethod: 'cash' })} style={{ accentColor: GOLD }} />
                    <Wallet style={{ color: GOLD, width: 20, height: 20 }} />
                    <div>
                      <p style={{ color: '#fff', fontWeight: 600, fontSize: '0.9rem' }}>Barzahlung bei Lieferung</p>
                      <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.8rem' }}>Bar beim Lieferanten bezahlen</p>
                    </div>
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '1rem', border: '1px solid rgba(255,255,255,0.05)', opacity: 0.4, cursor: 'not-allowed' }}>
                    <CreditCard style={{ color: 'rgba(255,255,255,0.3)', width: 20, height: 20 }} />
                    <div>
                      <p style={{ color: 'rgba(255,255,255,0.3)', fontWeight: 600, fontSize: '0.9rem' }}>PayPal</p>
                      <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.8rem' }}>Demnächst verfügbar</p>
                    </div>
                  </div>
                </div>
              </div>

              <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.75rem', lineHeight: 1.5 }}>
                <strong style={{ color: 'rgba(255,255,255,0.3)' }}>Widerrufsrecht:</strong> Für frisch zubereitete Speisen besteht gemäß{' '}
                <a href="https://www.gesetze-im-internet.de/bgb/__312g.html" target="_blank" rel="noreferrer" style={{ color: GOLD, textDecoration: 'underline' }}>§ 312g Abs. 2 Nr. 2 BGB</a>{' '}
                kein Widerrufsrecht.
              </p>

              <button type="submit" disabled={isSubmitting}
                style={{ width: '100%', background: isSubmitting ? 'rgba(200,169,81,0.5)' : GOLD, color: '#000', border: 'none', padding: '1.1rem', fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.2rem', letterSpacing: '0.2em', cursor: isSubmitting ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: isSubmitting ? 'none' : '0 0 24px rgba(200,169,81,0.25)' }}>
                {isSubmitting ? 'WIRD VERARBEITET...' : orderType === 'pickup' ? 'JETZT BESTELLEN — ABHOLUNG' : 'JETZT BESTELLEN — LIEFERUNG'}
              </button>
            </form>
          </div>

          {/* Order Summary — Right Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'sticky', top: '1rem', alignSelf: 'start' }}>
            {/* Zeit-Wahl */}
            <div style={cardStyle}>
              <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.3rem', color: '#fff', letterSpacing: '0.1em', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid rgba(200,169,81,0.1)', paddingBottom: '0.75rem' }}>
                <Clock style={{ color: GOLD, width: 18, height: 18 }} />
                {orderType === 'delivery' ? 'LIEFERZEIT' : 'ABHOLZEIT'}
              </p>
              <div role="radiogroup" aria-label="Sofort oder geplante Uhrzeit" style={{ display: 'flex', gap: 4, marginBottom: '1rem', background: '#0a0a0a', border: '1px solid rgba(200,169,81,0.1)', padding: 4 }}>
                <button type="button" role="radio" aria-checked={requestedTime === 'asap'} onClick={() => setRequestedTime('asap')} style={{ flex: 1, padding: '0.6rem 0.5rem', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, transition: 'all 0.2s', ...(requestedTime === 'asap' ? { background: GOLD, color: '#000' } : { background: 'transparent', color: 'rgba(255,255,255,0.4)' }) }}>
                  {orderType === 'delivery' ? '~30–45 Min.' : '~20 Min.'}
                </button>
                <button type="button" role="radio" aria-checked={requestedTime === 'scheduled'} onClick={() => setRequestedTime('scheduled')} style={{ flex: 1, padding: '0.6rem 0.5rem', border: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, transition: 'all 0.2s', ...(requestedTime === 'scheduled' ? { background: GOLD, color: '#000' } : { background: 'transparent', color: 'rgba(255,255,255,0.4)' }) }}>
                  Uhrzeit wählen
                </button>
              </div>
              {requestedTime === 'scheduled' && (
                <div>
                  <label style={labelStyle}>{orderType === 'delivery' ? 'Lieferzeit *' : 'Abholzeit *'}</label>
                  <input type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
                </div>
              )}
            </div>

            {/* Bestellübersicht */}
            <div style={cardStyle}>
              <p style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.3rem', color: '#fff', letterSpacing: '0.1em', marginBottom: '1rem', borderBottom: '1px solid rgba(200,169,81,0.1)', paddingBottom: '0.75rem' }}>BESTELLÜBERSICHT</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {items.map((item) => (
                  <div key={`${item.id}-${item.variant || 'default'}-${(item.extras || []).join(',')}`}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: '1rem', borderBottom: '1px solid rgba(200,169,81,0.08)' }}>
                    <div style={{ display: 'flex', gap: 12, flex: 1 }}>
                      <img src={item.imageUrl || '/images/gemischter-salat.jpg'} alt={item.name}
                        style={{ width: 56, height: 56, objectFit: 'cover', flexShrink: 0 }}
                        onError={(e) => { (e.target as HTMLImageElement).src = '/images/gemischter-salat.jpg'; }} />
                      <div>
                        <p style={{ color: '#fff', fontWeight: 600, fontSize: '0.875rem' }}>{item.name}</p>
                        {item.variant && <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.75rem' }}>{item.variant}</p>}
                        {item.extras && item.extras.length > 0 && (
                          <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.75rem' }}>{item.extras.join(', ')}</p>
                        )}
                        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.75rem' }}>× {item.quantity}</p>
                      </div>
                    </div>
                    <p style={{ color: GOLD, fontWeight: 700, fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.1rem', letterSpacing: '0.05em', flexShrink: 0 }}>
                      {((item.price * item.quantity) / 100).toFixed(2)} €
                    </p>
                  </div>
                ))}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.5)', fontSize: '0.875rem' }}>
                    <span>Zwischensumme</span>
                    <span>{(getTotalPrice() / 100).toFixed(2)} €</span>
                  </div>
                  {tierDiscount.percent > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: GOLD, fontSize: '0.875rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Sparkles style={{ width: 14, height: 14 }} />{tierDiscount.label}
                      </span>
                      <span>−{((getTotalPrice() * tierDiscount.percent) / 10000).toFixed(2)} €</span>
                    </div>
                  )}
                  {orderType === 'delivery' && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'rgba(255,255,255,0.5)', fontSize: '0.875rem' }}>
                      <span>Liefergebühr</span>
                      <span style={{ color: GOLD }}>{getDeliveryFee(getTotalPrice()) === 0 ? 'Kostenlos' : `${(getDeliveryFee(getTotalPrice()) / 100).toFixed(2)} €`}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(200,169,81,0.2)', paddingTop: '0.75rem', marginTop: 4 }}>
                    <span style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.5rem', color: '#fff', letterSpacing: '0.08em' }}>GESAMT</span>
                    <span style={{ fontFamily: '"Bebas Neue", sans-serif', fontSize: '1.5rem', color: GOLD, letterSpacing: '0.05em', textShadow: '0 0 20px rgba(200,169,81,0.3)' }}>
                      {(((getTotalPrice() * (100 - tierDiscount.percent)) / 10000) + (orderType === 'delivery' ? getDeliveryFee(getTotalPrice()) / 100 : 0)).toFixed(2)} €
                    </span>
                  </div>
                </div>

                <div style={{ padding: '0.75rem', background: 'rgba(200,169,81,0.04)', border: '1px solid rgba(200,169,81,0.1)', fontSize: '0.75rem', color: 'rgba(255,255,255,0.3)', lineHeight: 1.8 }}>
                  {orderType === 'delivery' ? (
                    <><strong style={{ color: 'rgba(255,255,255,0.4)' }}>Lieferzeit:</strong> {requestedTime === 'scheduled' && scheduledTime ? scheduledTime : '30–45 Min.'}<br />
                    <strong style={{ color: 'rgba(255,255,255,0.4)' }}>MBW:</strong> {BUSINESS.MIN_ORDER_DISPLAY} · <strong style={{ color: 'rgba(255,255,255,0.4)' }}>Gebiet:</strong> {BUSINESS.POSTAL_CODE} {BUSINESS.CITY}</>
                  ) : (
                    <><strong style={{ color: 'rgba(255,255,255,0.4)' }}>Abholzeit:</strong> {requestedTime === 'scheduled' && scheduledTime ? scheduledTime : 'ca. 20 Min.'}<br />
                    <strong style={{ color: 'rgba(255,255,255,0.4)' }}>Adresse:</strong> {BUSINESS.ADDRESS}, {BUSINESS.POSTAL_CODE} {BUSINESS.CITY}</>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
