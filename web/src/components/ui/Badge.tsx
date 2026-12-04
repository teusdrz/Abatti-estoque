import type { ReactNode } from 'react';
import type { StockStatus } from '@/api/types';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';

const tones = {
  neutral: 'bg-sunken text-ink-soft',
  ok: 'bg-ok-bg text-ok',
  warn: 'bg-warn-bg text-warn',
  danger: 'bg-danger-bg text-danger',
  ink: 'bg-ink text-paper',
};

export function Badge({ tone = 'neutral', children, className }: { tone?: keyof typeof tones; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium whitespace-nowrap', tones[tone], className)}>
      {children}
    </span>
  );
}

const stockMeta: Record<StockStatus, { tone: 'ok' | 'warn' | 'danger'; label: string; dot: string }> = {
  ok: { tone: 'ok', label: 'Em estoque', dot: 'bg-ok' },
  low: { tone: 'warn', label: 'Estoque baixo', dot: 'bg-warn' },
  out: { tone: 'danger', label: 'Esgotado', dot: 'bg-danger' },
};

export const stockLabel = (s: StockStatus) => stockMeta[s].label;

/** Quantidade com indicador de cor. compact = apenas ponto + numero. */
export function StockIndicator({ status, qty, unit, compact }: { status: StockStatus; qty: number; unit: string; compact?: boolean }) {
  const meta = stockMeta[status];
  if (compact) {
    return (
      <span className="inline-flex items-center gap-2 tabular" title={meta.label}>
        <span className={cn('size-2 rounded-full', meta.dot)} aria-hidden />
        <span className={cn('font-medium', status !== 'ok' && (status === 'out' ? 'text-danger' : 'text-warn'))}>
          {formatNumber(qty)}
        </span>
        <span className="text-muted">{unit}</span>
        <span className="sr-only">{meta.label}</span>
      </span>
    );
  }
  return (
    <Badge tone={meta.tone}>
      <span className={cn('size-1.5 rounded-full', meta.dot)} aria-hidden />
      {meta.label}
    </Badge>
  );
}
