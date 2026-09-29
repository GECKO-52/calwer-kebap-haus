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

// All accents unified to gold — Calwer luxury system
const accentColorMap: Record<StatCardAccent, string> = {
  blue: '#C8A951',
  emerald: '#C8A951',
  amber: '#C8A951',
  violet: '#C8A951',
  rose: '#C8A951',
  slate: 'rgba(200,169,81,0.5)',
};

const accentGlowMap: Record<StatCardAccent, string> = {
  blue: '', emerald: '', amber: '', violet: '', rose: '', slate: '',
};

const accentIconMap: Record<StatCardAccent, string> = {
  blue: '', emerald: '', amber: '', violet: '', rose: '', slate: '',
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
      ? 'border-[rgba(200,169,81,0.3)]'
      : trend.direction === 'down'
        ? 'border-[rgba(255,80,80,0.3)]'
        : 'border-[rgba(255,255,255,0.1)]';

  const Icon =
    trend.direction === 'up'
      ? ChevronUp
      : trend.direction === 'down'
        ? ChevronDown
        : Minus;

  return (
    <span
      className={cn('inline-flex items-center gap-0.5 border px-1.5 py-0.5 text-[10px] font-medium tabular-nums', badgeClasses)}
      style={{
        color: trend.direction === 'up' ? '#C8A951' : trend.direction === 'down' ? 'rgba(255,80,80,0.8)' : 'rgba(255,255,255,0.35)',
        background: trend.direction === 'up' ? 'rgba(200,169,81,0.08)' : trend.direction === 'down' ? 'rgba(255,80,80,0.08)' : 'rgba(255,255,255,0.04)',
        fontFamily: 'monospace',
      }}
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
  const color = accentColorMap[accent];

  return (
    <div className="relative p-5 overflow-hidden" style={{ borderTop: `2px solid ${color}` }}>
      <div className="relative">
        <div className="flex items-start justify-between mb-4 gap-2">
          {Icon ? (
            <div style={{ width: 36, height: 36, border: '1px solid rgba(200,169,81,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon className="w-4 h-4" style={{ color }} />
            </div>
          ) : (
            <div className="text-[9px] tracking-[0.25em] uppercase" style={{ color: 'rgba(200,169,81,0.5)', fontFamily: 'var(--mono, monospace)' }}>
              {label}
            </div>
          )}
          {trend && <TrendBadge trend={trend} />}
        </div>
        {Icon && (
          <div className="text-[9px] tracking-[0.2em] uppercase mb-2" style={{ color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>
            {label}
          </div>
        )}
        <div className="tabular-nums" style={{ fontFamily: '"Bebas Neue", "Arial Black", sans-serif', fontSize: '2.2rem', color: '#fff', letterSpacing: '0.04em', lineHeight: 1 }}>
          {displayValue}
        </div>
        {hint && <div className="text-xs mt-2" style={{ color: 'rgba(255,255,255,0.25)' }}>{hint}</div>}
        {sparklineData && <Sparkline data={sparklineData} accent={accent} />}
      </div>
    </div>
  );
}

export function StatCard(props: StatCardProps) {
  const { href, placeholder, className } = props;

  const rootClasses = cn(
    'block transition',
    placeholder && 'opacity-60',
    href && 'cursor-pointer',
    className
  );

  const inner = (
    <motion.div
      whileHover={href ? { y: -3 } : undefined}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      style={{ background: '#111111', border: '1px solid rgba(200,169,81,0.1)', transition: 'border-color 0.25s' }}
      onMouseEnter={href ? (e) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(200,169,81,0.35)'; } : undefined}
      onMouseLeave={href ? (e) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(200,169,81,0.1)'; } : undefined}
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
