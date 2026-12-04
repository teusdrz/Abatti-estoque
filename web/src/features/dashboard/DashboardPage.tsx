import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Plus, ReceiptText } from 'lucide-react';
import { dashboardApi } from '@/api/endpoints';
import { qk } from '@/api/query-keys';
import { Button } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import { ProductThumb } from '@/components/ui/ProductThumb';
import { useAuth } from '@/features/auth/AuthProvider';
import { cn } from '@/lib/cn';
import { formatDate, formatMoney, formatNumber, formatPercent, formatRelative, percentChange } from '@/lib/format';
import { canEdit } from '@/lib/permissions';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: qk.dashboard, queryFn: dashboardApi.get });
  const today = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  return (
    <>
      <header className="flex flex-col gap-4 pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-muted first-letter:uppercase">{today}</p>
          <h1 className="mt-1 font-display text-[36px] leading-[1.05] font-medium sm:text-[44px]">
            {greeting()}, {user?.name.split(' ')[0]}
          </h1>
        </div>
        {canEdit(user) && (
          <div className="flex gap-2">
            <Link to="/valores"><Button variant="secondary" icon={<ReceiptText className="size-4" />}>Tabela de valores</Button></Link>
            <Link to="/produtos/novo"><Button icon={<Plus className="size-4" />}>Cadastrar produto</Button></Link>
          </div>
        )}
      </header>

      {isError ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
      ) : (
        <>
          {/* Resumo em uma faixa unica, dividida por linhas */}
          <section className="grid grid-cols-2 overflow-hidden rounded-md border border-line bg-paper md:grid-cols-3 xl:grid-cols-[1fr_1fr_1.6fr_1fr_1fr_1fr]" aria-label="Resumo do estoque">
            <Stat label="Produtos ativos" value={data && formatNumber(data.totals.products)} to="/produtos" />
            <Stat label="Peças em estoque" value={data && formatNumber(data.totals.units)} />
            <Stat label="Valor em estoque" value={data && formatMoney(data.totals.stockValueCents)} hint="pelo valor de venda" wide />
            <Stat label="Estoque baixo" value={data && formatNumber(data.totals.lowStock)} to="/produtos?stock=low" tone={data && data.totals.lowStock > 0 ? 'warn' : undefined} />
            <Stat label="Esgotados" value={data && formatNumber(data.totals.outOfStock)} to="/produtos?stock=out" tone={data && data.totals.outOfStock > 0 ? 'danger' : undefined} />
            <Stat label="Valores alterados" value={data && formatNumber(data.totals.priceChanges30d)} hint="últimos 30 dias" to="/valores" span />
          </section>

          <div className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <Panel title="Últimas alterações de valor" link={{ to: '/valores', label: 'Abrir tabela' }}>
              {isPending ? (
                <RowsSkeleton />
              ) : data.recentPrices.length === 0 ? (
                <p className="px-5 py-10 text-center text-muted">Nenhum valor alterado ainda.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.recentPrices.map((r) => {
                    const change = percentChange(r.oldPriceCents, r.newPriceCents)!;
                    return (
                      <li key={r.id}>
                        <Link to={`/produtos/${r.productId}`} className="flex items-center gap-3.5 px-5 py-3 hover:bg-[#fafaf9]">
                          <ProductThumb src={r.thumb} alt="" className="size-11 rounded-sm" iconSize="size-4" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{r.name}</p>
                            <p className="truncate text-[12.5px] text-muted">
                              {formatDate(r.changedAt)} · {formatRelative(r.changedAt)}{r.userName ? ` · ${r.userName}` : ''}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="tabular font-semibold">{formatMoney(r.newPriceCents)}</p>
                            <p className={cn('inline-flex items-center gap-0.5 text-[12.5px] tabular', change >= 0 ? 'text-ok' : 'text-danger')}>
                              {change >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                              {formatPercent(change)}
                            </p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="Repor estoque" link={{ to: '/produtos?stock=low', label: 'Ver todos' }}>
              {isPending ? (
                <RowsSkeleton />
              ) : data.lowStock.length === 0 ? (
                <p className="px-5 py-10 text-center text-muted">Todos os produtos estão acima do estoque mínimo.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.lowStock.map((p) => (
                    <li key={p.id}>
                      <Link to={`/produtos/${p.id}`} className="flex items-center gap-3.5 px-5 py-3 hover:bg-[#fafaf9]">
                        <ProductThumb src={p.thumb} alt="" className="size-11 rounded-sm" iconSize="size-4" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{p.name}</p>
                          <p className="text-[12.5px] text-muted">{p.sku}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className={cn('tabular font-semibold', p.stockQty <= 0 ? 'text-danger' : 'text-warn')}>
                            {p.stockQty <= 0 ? 'Esgotado' : `${formatNumber(p.stockQty)} ${p.unit}`}
                          </p>
                          <p className="text-[12.5px] text-muted tabular">mínimo {formatNumber(p.minStock)}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}

function Stat({
  label, value, hint, to, tone, wide, span,
}: { label: string; value?: string; hint?: string; to?: string; tone?: 'warn' | 'danger'; wide?: boolean; span?: boolean }) {
  const body = (
    <>
      <span className="text-[13px] text-muted">{label}</span>
      {value === undefined ? (
        <Skeleton className="mt-2 h-7 w-20" />
      ) : (
        <span className={cn('mt-1 block font-semibold tracking-tight tabular', wide ? 'text-[22px]' : 'text-[26px]', tone === 'warn' && 'text-warn', tone === 'danger' && 'text-danger')}>
          {value}
        </span>
      )}
      {hint && <span className="text-[12px] text-subtle">{hint}</span>}
    </>
  );
  const cls = cn('flex flex-col border-line px-5 py-4 -mr-px -mb-px border-r border-b min-w-0', (wide || span) && 'col-span-2 md:col-span-1');
  return to ? (
    <Link to={to} className={cn(cls, 'transition-colors hover:bg-canvas')}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Panel({ title, link, children }: { title: string; link?: { to: string; label: string }; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[16px] font-semibold">{title}</h2>
        {link && (
          <Link to={link.to} className="inline-flex items-center gap-0.5 text-[13px] text-muted hover:text-ink">
            {link.label} <ChevronRight className="size-4" />
          </Link>
        )}
      </div>
      <div className="overflow-hidden rounded-md border border-line bg-paper">{children}</div>
    </section>
  );
}

function RowsSkeleton() {
  return (
    <div className="divide-y divide-line">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3.5 px-5 py-3">
          <Skeleton className="size-11" />
          <div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/5" /><Skeleton className="h-3 w-2/5" /></div>
        </div>
      ))}
    </div>
  );
}
