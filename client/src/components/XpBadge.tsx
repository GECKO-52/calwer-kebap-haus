import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Trophy, Flame, Crown, Sparkles } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

interface TierInfo {
  name: string;
  label: string;
  minXp: number;
}

const TIER_ICONS: Record<string, typeof Star> = {
  hungrig: Star,
  kenner: Flame,
  stammgast: Trophy,
  usta: Crown,
  ehrengast: Sparkles,
};

const TIER_COLORS: Record<string, string> = {
  hungrig: 'from-zinc-400 to-zinc-500',
  kenner: 'from-amber-400 to-orange-500',
  stammgast: 'from-emerald-400 to-green-600',
  usta: 'from-blue-400 to-indigo-600',
  ehrengast: 'from-purple-400 to-pink-600',
};

interface XpBadgeProps {
  phoneHash: string | null;
  compact?: boolean;
}

interface GamificationState {
  currentXp: number;
  tierLevel: string;
  tierLabel: string;
  totalOrders: number;
  streakWeeks: number;
  unlockedAchievements: string[];
  nextTier: { tier: TierInfo; xpNeeded: number } | null;
}

export default function XpBadge({ phoneHash, compact = false }: XpBadgeProps) {
  const [state, setState] = useState<GamificationState | null>(null);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [prevTier, setPrevTier] = useState<string | null>(null);

  useEffect(() => {
    if (!phoneHash) return;

    async function load() {
      try {
        const res = await fetch(`/api/gamification/status/${phoneHash}`);
        if (res.ok) setState(await res.json());
      } catch {
        // gamification not available
      }
    }
    load();
  }, [phoneHash]);

  // Realtime subscription for live XP updates
  useEffect(() => {
    if (!phoneHash || !isSupabaseConfigured || !supabase) return;

    const channel = supabase
      .channel(`xp-${phoneHash.slice(0, 8)}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'userGamification',
          filter: `phoneHash=eq.${phoneHash}`,
        },
        (payload) => {
          const row = payload.new as any;
          const oldTier = state?.tierLevel;
          setState((prev) => prev ? {
            ...prev,
            currentXp: row.currentXp,
            tierLevel: row.tierLevel,
            totalOrders: row.totalOrders,
            streakWeeks: row.streakWeeks,
            unlockedAchievements: row.unlockedAchievements ?? [],
          } : prev);

          if (oldTier && row.tierLevel !== oldTier) {
            setPrevTier(oldTier);
            setShowLevelUp(true);
            setTimeout(() => setShowLevelUp(false), 4000);
          }
        }
      )
      .subscribe();

    return () => { supabase?.removeChannel(channel); };
  }, [phoneHash, state?.tierLevel]);

  if (!state) return null;

  const Icon = TIER_ICONS[state.tierLevel] ?? Star;
  const gradient = TIER_COLORS[state.tierLevel] ?? TIER_COLORS.hungrig;
  const progress = state.nextTier
    ? ((state.currentXp - (state.nextTier.tier.minXp - state.nextTier.xpNeeded)) /
        (state.nextTier.tier.minXp - (state.nextTier.tier.minXp - state.nextTier.xpNeeded))) *
      100
    : 100;

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <div className={`w-6 h-6 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center`}>
          <Icon className="w-3 h-3 text-white" />
        </div>
        <span className="text-xs font-medium">{state.currentXp} XP</span>
      </div>
    );
  }

  return (
    <>
      {/* Level-Up Overlay */}
      <AnimatePresence>
        {showLevelUp && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none"
          >
            <div className="bg-background/90 border border-primary/40 rounded-2xl p-8 shadow-2xl text-center backdrop-blur-lg">
              <motion.div
                animate={{ rotate: [0, -10, 10, -5, 5, 0], scale: [1, 1.3, 1.3, 1.1, 1.1, 1] }}
                transition={{ duration: 0.8 }}
              >
                <Icon className={`w-16 h-16 mx-auto text-transparent bg-clip-text bg-gradient-to-br ${gradient}`} />
              </motion.div>
              <h2 className="text-2xl font-bold mt-4">Level Up!</h2>
              <p className="text-lg text-primary mt-1">{state.tierLabel}</p>
              <p className="text-sm text-muted-foreground mt-2">{state.currentXp} XP erreicht</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Badge Card */}
      <div className="rounded-xl border border-border/50 bg-card p-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}
          >
            <Icon className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold truncate">{state.tierLabel}</span>
              <span className="text-xs text-muted-foreground">{state.currentXp} XP</span>
            </div>
            {state.nextTier && (
              <>
                <div className="mt-1.5 h-1.5 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    className={`h-full rounded-full bg-gradient-to-r ${gradient}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(progress, 100)}%` }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />
                </div>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  Noch {state.nextTier.xpNeeded} XP bis {state.nextTier.tier.label}
                </p>
              </>
            )}
          </div>
        </div>
        {state.streakWeeks > 0 && (
          <div className="mt-2 flex items-center gap-1 text-xs text-orange-400">
            <Flame className="w-3 h-3" />
            {state.streakWeeks} Wochen-Streak
          </div>
        )}
      </div>
    </>
  );
}
