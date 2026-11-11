import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Star, Flame, Trophy, Crown, Sparkles,
  ArrowLeft, Phone, Gift, ChevronRight, Loader2,
  User, Check,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';

/* ─── Profile stubs (DSGVO: keine persistente Datenspeicherung) ─ */
const PROFILE_STORAGE_KEY = 'calwer_customer_profile';

export interface CustomerProfile {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryStreet: string;
  deliveryHouseNumber: string;
  deliveryFloor: string;
  deliveryPostalCode: string;
  deliveryCity: string;
}

export function loadProfile(): CustomerProfile | null {
  try {
    const stored = localStorage.getItem(PROFILE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: CustomerProfile) {
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

/* ─── Gamification types ────────────────────────────────────────── */
interface GamificationStatus {
  phoneHash: string;
  xpTotal: number;
  tierLevel: string;
  tierLabel: string;
  streakDays: number;
  achievements: string[];
}

const TIERS = [
  { name: 'hungrig', label: 'Hungriger Gast', minXp: 0, icon: Star, color: 'text-zinc-400', bg: 'from-zinc-400 to-zinc-500', discount: 0 },
  { name: 'kenner', label: 'Döner-Kenner', minXp: 200, icon: Flame, color: 'text-amber-400', bg: 'from-amber-400 to-orange-500', discount: 3 },
  { name: 'stammgast', label: 'Stammgast', minXp: 500, icon: Trophy, color: 'text-emerald-400', bg: 'from-emerald-400 to-green-600', discount: 5 },
  { name: 'usta', label: 'Usta', minXp: 1200, icon: Crown, color: 'text-blue-400', bg: 'from-blue-400 to-indigo-600', discount: 8 },
  { name: 'ehrengast', label: 'Usta-Ehrengast', minXp: 3000, icon: Sparkles, color: 'text-purple-400', bg: 'from-purple-400 to-pink-600', discount: 12 },
] as const;

function getTierInfo(tierName: string) {
  return TIERS.find(t => t.name === tierName) ?? TIERS[0];
}

function getNextTier(tierName: string) {
  const idx = TIERS.findIndex(t => t.name === tierName);
  return idx >= 0 && idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
}

const G = '#C8A951';

/* ─── Section Card ──────────────────────────────────────────────── */
function SectionCard({
  title,
  icon: Icon,
  badge,
  children,
  delay = 0,
}: {
  title: string;
  icon: LucideIcon;
  badge?: React.ReactNode;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200, delay }}
      className="rounded-xl overflow-hidden"
      style={{
        background: 'rgba(17,17,17,0.9)',
        border: '1px solid rgba(200,169,81,0.1)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-3">
        <div className="w-7 h-7 rounded-md flex items-center justify-center"
          style={{ background: 'rgba(200,169,81,0.1)' }}>
          <Icon size={14} style={{ color: G }} />
        </div>
        <h3 style={{
          fontFamily: '"Bebas Neue", sans-serif',
          fontSize: '1.05rem',
          color: '#fff',
          letterSpacing: '0.1em',
        }}>
          {title}
        </h3>
        {badge && <div className="ml-auto">{badge}</div>}
      </div>
      <div className="px-5 pb-5">
        {children}
      </div>
    </motion.div>
  );
}

/* ─── Gold Button ───────────────────────────────────────────────── */
function GoldButton({
  children,
  loading,
  ...props
}: {
  children: React.ReactNode;
  loading?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className="w-full flex items-center justify-center gap-2.5 py-3 rounded-lg text-black transition-all duration-200 hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
      style={{
        background: `linear-gradient(135deg, ${G} 0%, #b89a3e 100%)`,
        fontFamily: '"Bebas Neue", sans-serif',
        fontSize: '1rem',
        letterSpacing: '0.18em',
        boxShadow: '0 2px 12px rgba(200,169,81,0.2)',
      }}
    >
      {loading ? (
        <Loader2 size={18} className="animate-spin" />
      ) : (
        children
      )}
    </button>
  );
}

/* ─── Main Component ────────────────────────────────────────────── */
export default function MeinKonto() {
  const [, setLocation] = useLocation();
  const [phone, setPhone] = useState('');
  const [phoneHash, setPhoneHash] = useState<string | null>(null);
  const [status, setStatus] = useState<GamificationStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [easterCode, setEasterCode] = useState('');
  const [easterLoading, setEasterLoading] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('calwer-phone-hash');
    if (saved) setPhoneHash(saved);
  }, []);

  useEffect(() => {
    if (!phoneHash) return;
    setLoading(true);
    fetch(`/api/gamification/status/${phoneHash}`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => setStatus(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [phoneHash]);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/gamification/hash-phone/${encodeURIComponent(phone.trim())}`);
      if (!res.ok) throw new Error();
      const { phoneHash: hash } = await res.json();
      localStorage.setItem('calwer-phone-hash', hash);
      setPhoneHash(hash);
    } catch {
      toast.error('Telefonnummer nicht gefunden.');
    } finally {
      setLoading(false);
    }
  };

  const handleEasterEgg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneHash || !easterCode.trim()) return;
    setEasterLoading(true);
    try {
      const res = await fetch('/api/gamification/easter-egg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneHash, codeword: easterCode.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (res.ok && data.found && !data.alreadyUnlocked) {
        toast.success(`${data.achievement ?? 'Easter Egg'} freigeschaltet! +${data.xpGranted} XP`);
        const fresh = await fetch(`/api/gamification/status/${phoneHash}`);
        if (fresh.ok) setStatus(await fresh.json());
      } else if (data.alreadyUnlocked) {
        toast.error(`"${data.achievement}" hast du schon freigeschaltet!`);
      } else {
        toast.error(data.error ?? 'Code nicht erkannt.');
      }
    } catch {
      toast.error('Fehler beim Einlösen.');
    } finally {
      setEasterLoading(false);
      setEasterCode('');
    }
  };

  const tier = status ? getTierInfo(status.tierLevel) : null;
  const nextTier = status ? getNextTier(status.tierLevel) : null;
  const xp = status?.xpTotal ?? 0;
  const progress = tier && nextTier && (nextTier.minXp - tier.minXp) > 0
    ? Math.min(100, Math.round(((xp - tier.minXp) / (nextTier.minXp - tier.minXp)) * 100))
    : 100;

  return (
    <div className="min-h-screen" style={{ background: '#0a0a0a' }}>
      {/* Header */}
      <div className="sticky top-0 z-10 backdrop-blur-xl"
        style={{ background: 'rgba(10,10,10,0.85)', borderBottom: '1px solid rgba(200,169,81,0.08)' }}>
        <div className="max-w-lg mx-auto flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => setLocation('/menu')}
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
          >
            <ArrowLeft size={18} className="text-white/40" />
          </button>
          <h1 style={{
            fontFamily: '"Bebas Neue", sans-serif',
            fontSize: '1.3rem',
            color: '#fff',
            letterSpacing: '0.12em',
          }}>
            MEIN KONTO
          </h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 pt-4 pb-24 flex flex-col gap-4">
        {!phoneHash ? (
          /* ─── Not logged in: Phone entry ─── */
          <SectionCard title="PUNKTE & RABATTE" icon={Star} delay={0}>
            <div className="text-center mb-5">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', damping: 15, stiffness: 200, delay: 0.15 }}
                className="w-16 h-16 rounded-xl mx-auto mb-4 flex items-center justify-center"
                style={{ background: 'rgba(200,169,81,0.08)', border: '1px solid rgba(200,169,81,0.15)' }}
              >
                <User size={26} style={{ color: G }} />
              </motion.div>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.25 }}
                className="text-white/30 text-[0.85rem] leading-relaxed"
              >
                Gib deine Telefonnummer ein,<br />um deine Punkte & Rabatte zu sehen.
              </motion.p>
            </div>
            <form onSubmit={handlePhoneSubmit} className="flex flex-col gap-3">
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.3 }}
              >
                <label className="flex items-center gap-1.5 text-[11px] tracking-[0.18em] uppercase mb-1.5"
                  style={{ color: 'rgba(200,169,81,0.55)', fontFamily: 'monospace' }}>
                  Telefonnummer
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'rgba(200,169,81,0.3)' }}>
                    <Phone size={16} />
                  </div>
                  <input
                    type="tel"
                    placeholder="+49 176 12345678"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-lg text-[0.9rem] text-white placeholder:text-white/15 focus:outline-none"
                    style={{
                      background: 'rgba(200,169,81,0.04)',
                      border: '1px solid rgba(200,169,81,0.12)',
                    }}
                    onFocus={e => {
                      e.target.style.border = `1px solid rgba(200,169,81,0.4)`;
                      e.target.style.boxShadow = `0 0 0 3px rgba(200,169,81,0.08)`;
                    }}
                    onBlur={e => {
                      e.target.style.border = '1px solid rgba(200,169,81,0.12)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', damping: 20, stiffness: 180, delay: 0.4 }}
              >
                <GoldButton type="submit" loading={loading}>
                  <Phone size={16} />
                  ANMELDEN
                </GoldButton>
              </motion.div>
            </form>
          </SectionCard>
        ) : loading ? (
          <div className="flex justify-center pt-16">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Loader2 size={32} className="animate-spin" style={{ color: G }} />
            </motion.div>
          </div>
        ) : status && tier ? (
          <>
            {/* ─── Tier Card ─── */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 22, stiffness: 160 }}
              className="rounded-xl overflow-hidden relative"
              style={{
                background: 'rgba(17,17,17,0.95)',
                border: `1.5px solid rgba(200,169,81,0.25)`,
              }}
            >
              <div className="absolute top-0 right-0 w-32 h-32 pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(200,169,81,0.1) 0%, transparent 70%)' }} />

              <div className="p-5 flex items-center gap-4">
                <motion.div
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', damping: 12, stiffness: 200, delay: 0.15 }}
                  className="w-16 h-16 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: 'rgba(200,169,81,0.08)', border: '1px solid rgba(200,169,81,0.2)' }}
                >
                  <tier.icon size={28} style={{ color: G }} />
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.2 }}
                >
                  <p className="text-white/30 text-[10px] tracking-[0.2em] uppercase" style={{ fontFamily: 'monospace' }}>
                    Deine Stufe
                  </p>
                  <p style={{
                    fontFamily: '"Bebas Neue", sans-serif',
                    fontSize: '1.75rem',
                    color: G,
                    letterSpacing: '0.06em',
                    lineHeight: 1.1,
                  }}>
                    {tier.label}
                  </p>
                  <p className="text-white/40 text-sm mt-0.5">{xp} XP</p>
                </motion.div>
              </div>

              <AnimatePresence>
                {tier.discount > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    transition={{ duration: 0.35, delay: 0.3 }}
                    className="mx-5 mb-5 rounded-lg text-center py-3"
                    style={{ background: 'rgba(200,169,81,0.06)', border: '1px solid rgba(200,169,81,0.12)' }}
                  >
                    <p style={{
                      fontFamily: '"Bebas Neue", sans-serif',
                      fontSize: '1.4rem',
                      color: G,
                      letterSpacing: '0.08em',
                    }}>
                      {tier.discount}% RABATT
                    </p>
                    <p className="text-white/25 text-xs">Automatisch beim nächsten Checkout</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* ─── Progress ─── */}
            {nextTier && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', damping: 24, stiffness: 200, delay: 0.1 }}
                className="rounded-xl p-4"
                style={{ background: 'rgba(17,17,17,0.9)', border: '1px solid rgba(200,169,81,0.1)' }}
              >
                <div className="flex justify-between mb-2">
                  <span className="text-white/40 text-[0.82rem]">Nächste Stufe: {nextTier.label}</span>
                  <span className="text-sm" style={{ color: G, fontFamily: 'monospace' }}>
                    {nextTier.minXp - xp} XP
                  </span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.4 }}
                    className="h-full rounded-full"
                    style={{ background: `linear-gradient(to right, rgba(200,169,81,0.5), ${G})` }}
                  />
                </div>
                <p className="text-white/20 text-xs mt-1.5">{nextTier.discount}% Rabatt ab {nextTier.label}</p>
              </motion.div>
            )}

            {/* ─── Alle Stufen ─── */}
            <SectionCard title="ALLE STUFEN" icon={Trophy} delay={0.15}>
              <div className="flex flex-col gap-1.5">
                {TIERS.map((t, i) => {
                  const Icon = t.icon;
                  const reached = xp >= t.minXp;
                  return (
                    <motion.div
                      key={t.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.2 + i * 0.06 }}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all"
                      style={{
                        background: reached ? 'rgba(200,169,81,0.05)' : 'transparent',
                        border: `1px solid ${reached ? 'rgba(200,169,81,0.12)' : 'rgba(255,255,255,0.03)'}`,
                        opacity: reached ? 1 : 0.35,
                      }}
                    >
                      <Icon size={16} style={{ color: G }} />
                      <div className="flex-1 min-w-0">
                        <span className="text-[0.85rem] font-semibold" style={{ color: reached ? '#fff' : 'rgba(255,255,255,0.5)' }}>
                          {t.label}
                        </span>
                        <span className="text-white/20 text-xs ml-2">ab {t.minXp} XP</span>
                      </div>
                      {t.discount > 0 && (
                        <span className="text-xs font-bold" style={{ color: G, fontFamily: 'monospace' }}>
                          {t.discount}%
                        </span>
                      )}
                      {reached && <Check size={13} style={{ color: G }} />}
                    </motion.div>
                  );
                })}
              </div>
            </SectionCard>

            {/* ─── XP Sammeln ─── */}
            <SectionCard title="XP SAMMELN" icon={Sparkles} delay={0.2}>
              <div className="flex flex-col">
                {[
                  { label: 'Bestellung aufgeben', xp: '+50 XP' },
                  { label: 'Erste Bestellung', xp: '+100 XP' },
                  { label: 'Neues Gericht ausprobiert', xp: '+20 XP' },
                  { label: 'Sprachbestellung (KI)', xp: '+25 XP' },
                  { label: 'Wochenstreak', xp: '+30 XP' },
                  { label: 'Geheimcode gefunden', xp: '+150 XP' },
                ].map((item, i) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.25 + i * 0.05 }}
                    className="flex justify-between py-2.5"
                    style={{ borderBottom: i < 5 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}
                  >
                    <span className="text-white/35 text-[0.85rem]">{item.label}</span>
                    <span className="text-sm font-bold" style={{ color: G, fontFamily: 'monospace' }}>{item.xp}</span>
                  </motion.div>
                ))}
              </div>
            </SectionCard>

            {/* ─── Geheimcode ─── */}
            <SectionCard title="GEHEIMCODE" icon={Gift} delay={0.25}>
              <form onSubmit={handleEasterEgg} className="flex gap-2">
                <div className="flex-1 relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: 'rgba(200,169,81,0.3)' }}>
                    <Gift size={16} />
                  </div>
                  <input
                    placeholder="Geheimcode eingeben…"
                    value={easterCode}
                    onChange={e => setEasterCode(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-lg text-[0.9rem] text-white placeholder:text-white/15 focus:outline-none"
                    style={{
                      background: 'rgba(200,169,81,0.04)',
                      border: '1px solid rgba(200,169,81,0.12)',
                    }}
                    onFocus={e => {
                      e.target.style.border = `1px solid rgba(200,169,81,0.4)`;
                      e.target.style.boxShadow = `0 0 0 3px rgba(200,169,81,0.08)`;
                    }}
                    onBlur={e => {
                      e.target.style.border = '1px solid rgba(200,169,81,0.12)';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={easterLoading || !easterCode.trim()}
                  className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{ background: G }}
                >
                  {easterLoading ? (
                    <Loader2 size={16} className="animate-spin text-black" />
                  ) : (
                    <ChevronRight size={18} className="text-black" />
                  )}
                </button>
              </form>
            </SectionCard>

            {/* Logout */}
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              onClick={() => { localStorage.removeItem('calwer-phone-hash'); setPhoneHash(null); setStatus(null); }}
              className="text-white/20 text-[0.82rem] py-2 hover:text-white/40 transition-colors tracking-[0.08em]"
            >
              Andere Nummer eingeben
            </motion.button>
          </>
        ) : (
          <SectionCard title="NICHT GEFUNDEN" icon={User}>
            <div className="text-center py-4">
              <p className="text-white/35 mb-4">Keine Punkte gefunden für diese Nummer.</p>
              <button
                onClick={() => { localStorage.removeItem('calwer-phone-hash'); setPhoneHash(null); }}
                className="px-6 py-2 rounded-lg text-sm transition-all hover:bg-white/5"
                style={{ color: G, border: '1px solid rgba(200,169,81,0.2)' }}
              >
                Andere Nummer
              </button>
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
