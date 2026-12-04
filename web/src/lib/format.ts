const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const num = new Intl.NumberFormat('pt-BR');
const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

export const formatMoney = (cents: number | null | undefined) => (cents === null || cents === undefined ? '—' : brl.format(cents / 100));
export const formatNumber = (n: number) => num.format(n);
export const formatDate = (iso: string | null | undefined) => (iso ? dateFmt.format(new Date(iso)) : '—');
export const formatDateTime = (iso: string | null | undefined) => (iso ? dateTimeFmt.format(new Date(iso)) : '—');

/** "hoje", "ontem", "há 5 dias", "há 3 meses" */
export function formatRelative(iso: string | null | undefined): string {
  if (!iso) return '—';
  const diffMs = new Date(iso).getTime() - Date.now();
  const days = Math.round(diffMs / 86_400_000);
  if (Math.abs(days) < 1) {
    const hours = Math.round(diffMs / 3_600_000);
    if (Math.abs(hours) < 1) return 'agora há pouco';
    return rtf.format(hours, 'hour');
  }
  if (Math.abs(days) < 30) return rtf.format(days, 'day');
  const months = Math.round(days / 30);
  if (Math.abs(months) < 12) return rtf.format(months, 'month');
  return rtf.format(Math.round(days / 365), 'year');
}

/** Variação percentual entre dois valores em centavos. */
export function percentChange(oldCents: number | null, newCents: number): number | null {
  if (!oldCents) return null;
  return ((newCents - oldCents) / oldCents) * 100;
}

export const formatPercent = (value: number, digits = 1) =>
  `${value > 0 ? '+' : ''}${value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;

export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
