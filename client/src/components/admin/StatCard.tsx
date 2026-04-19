import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'wouter';
import type { LucideIcon } from 'lucide-react';
import { ChevronUp, ChevronDown, Minus } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line } from 'recharts';
import { cn } from '@/lib/utils';

export type StatCardAccent = 'blue' | 'emerald' | 'amber' | 'violet' | 'rose' | 'slate';

export interface StatCardTrend {
  value: number;
  label: string;
  direction: 'up' | 'down' | 'flat';
}

export interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  trend?: StatCardTrend;
  sparklineData?: number[];
  icon?: LucideIcon;
  accent?: StatCardAccent;
  href?: string;
  placeholder?: boolean;
  className?: string;
}

const PLACEHOLDER_VALUE = '—'; // U+2014 Em-Dash
const UNICODE_MINUS = '\u2212'; // U+2212 Minus sign, not ASCII '-'

const accentColorMap: Record<StatCardAccent, string> = {
  blue: '#3b82f6',
  emerald: '#10b981',
  amber: '#f59e0b',
  violet: '#8b5cf6',
  rose: '#f43f5e',
  slate: '#64748b',
};

const accentGlowMap: Record<StatCardAccent, string> = {
  blue: 'bg-blue-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  violet: 'bg-violet-500',
  rose: 'bg-rose-500',
  slate: 'bg-slate-500',
};

const accentIconMap: Record<StatCardAccent, string> = {
  blue: 'text-blue-400',
  emerald: 'text-emerald-400',
  amber: 'text-amber-400',
  violet: 'text-violet-400',
  rose: 'text-rose-400',
  slate: 'text-slate-400',
};

function formatTrendValue(trend: StatCardTrend): string {
  if (trend.direction === 'flat') return '±0%';
  const abs = Math.abs(trend.value).toFixed(1);
  return trend.direction === 'up' ? `+${abs}%` : `${UNICODE_MINUS}${abs}%`;
}

function TrendBadge({ trend }: { trend: StatCardTrend }): ReactNode {
  const label =
    trend.direction === 'up'
      ? 'Trend aufwärts'
      : trend.direction === 'down'
        ? 'Trend abwärts'
        : 'Trend unverändert';

  const badgeClasses =
    trend.direction === 'up'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : trend.direction === 'down'
        ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
        : 'bg-slate-500/15 text-slate-300 border-slate-500/30';

  const Icon =
    trend.direction === 'up'
      ? ChevronUp
      : trend.direction === 'down'
        ? ChevronDown
        : Minus;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
        badgeClasses
      )}
      title={trend.label}
    >
      <Icon className="h-3 w-3" aria-label={label} />
      <span>{formatTrendValue(trend)}</span>
    </span>
  );
}

function Sparkline({ data, accent }: { data: number[]; accent: StatCardAccent }): ReactNode {
  if (data.length === 0) return null;
  return (
    <div className="h-12 -mx-4 -mb-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data.map((v, i) => ({ i, v }))}>
          <Line
            type="monotone"
            dataKey="v"
            stroke={accentColorMap[accent]}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function CardBody({
  label,
  value,
  hint,
  trend,
  sparklineData,
  icon: Icon,
  accent = 'slate',
  placeholder,
}: StatCardProps): ReactNode {
  const displayValue = placeholder ? PLACEHOLDER_VALUE : value;

  return (
    <div className="relative p-5 overflow-hidden">
      <div
        className={cn(
          'absolute -top-4 -right-4 w-24 h-24 rounded-full blur-2xl opacity-10 pointer-events-none',
          accentGlowMap[accent]
        )}
      />
      <div className="relative">
        <div className="flex items-start justify-between mb-4 gap-2">
          {Icon ? (
            <div
              className={cn(
                'w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center'
              )}
            >
              <Icon className={cn('w-4 h-4', accentIconMap[accent])} />
            </div>
          ) : (
            <div className="text-xs font-medium text-slate-400 uppercase tracking-wide">
              {label}
            </div>
          )}
          {trend && <TrendBadge trend={trend} />}
        </div>
        {Icon && (
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-1">
            {label}
          </div>
        )}
        <div className="text-3xl font-bold tabular-nums text-white tracking-tight">
          {displayValue}
        </div>
        {hint && <div className="text-xs text-slate-500 mt-2">{hint}</div>}
        {sparklineData && <Sparkline data={sparklineData} accent={accent} />}
      </div>
    </div>
  );
}

export function StatCard(props: StatCardProps) {
  const { href, placeholder, className } = props;

  const rootClasses = cn(
    'block rounded-lg bg-white/[0.03] border border-white/10 hover:border-white/20 transition',
    placeholder && 'opacity-60',
    href && 'cursor-pointer',
    className
  );

  const inner = (
    <motion.div
      whileHover={href ? { y: -2 } : undefined}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    >
      <CardBody {...props} />
    </motion.div>
  );

  if (href) {
    return (
      <Link href={href} className={rootClasses}>
        {inner}
      </Link>
    );
  }

  return <div className={rootClasses}>{inner}</div>;
}
