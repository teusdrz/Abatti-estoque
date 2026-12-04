import { Link } from 'react-router';
import { ChevronRight, PencilLine } from 'lucide-react';
import type { ProductListItem } from '@/api/types';
import { StockIndicator } from '@/components/ui/Badge';
import { ProductThumb } from '@/components/ui/ProductThumb';
import { Skeleton } from '@/components/ui/Feedback';
import { formatDate, formatMoney, formatRelative } from '@/lib/format';

/** Grade de colunas compartilhada entre cabecalho e linhas (computador). */
const COLS = 'lg:grid-cols-[minmax(0,1fr)_150px_120px_150px_150px_36px] md:grid-cols-[minmax(0,1fr)_120px_150px_150px_36px]';

export function ProductListHeader() {
  return (
    <div className={`hidden gap-4 border-b border-line px-4 pb-2.5 text-[12.5px] text-muted md:grid ${COLS}`}>
      <span>Produto</span>
      <span className="hidden lg:block">Categoria</span>
      <span>Estoque</span>
      <span className="text-right">Valor</span>
      <span>Valor atualizado</span>
      <span />
    </div>
  );
}

export function ProductRow({
  product: p, href, onEditPrice,
}: { product: ProductListItem; href: string; onEditPrice?: (p: ProductListItem) => void }) {
  return (
    <div className="group relative border-b border-line bg-paper transition-colors last:border-b-0 hover:bg-[#fafaf9]">
      {/* Celular */}
      <div className="flex gap-3.5 p-3.5 md:hidden">
        <ProductThumb src={p.image?.thumb} alt={p.name} className="size-[72px] rounded-sm" />
        <div className="flex min-w-0 flex-1 flex-col">
          <Link to={href} className="line-clamp-2 font-medium leading-snug after:absolute after:inset-0">
            {p.name}
          </Link>
          <span className="mt-0.5 text-[12.5px] text-muted">{p.sku}</span>
          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
            <div>
              <div className="tabular text-[15px] font-semibold">{formatMoney(p.priceCents)}</div>
              <div className="text-[12px] text-muted">atualizado em {formatDate(p.priceUpdatedAt)}</div>
            </div>
            <StockIndicator status={p.stockStatus} qty={p.stockQty} unit={p.unit} compact />
          </div>
        </div>
      </div>

      {/* Tablet e computador */}
      <div className={`hidden items-center gap-4 px-4 py-2.5 md:grid ${COLS}`}>
        <div className="flex min-w-0 items-center gap-3.5">
          <ProductThumb src={p.image?.thumb} alt={p.name} className="size-14 rounded-sm" />
          <div className="min-w-0">
            <Link to={href} className="block truncate font-medium after:absolute after:inset-0 focus-visible:outline-none">
              {p.name}
            </Link>
            <span className="block truncate text-[12.5px] text-muted">{p.sku}</span>
          </div>
        </div>
        <span className="hidden truncate text-muted lg:block">{p.categoryName ?? 'Sem categoria'}</span>
        <StockIndicator status={p.stockStatus} qty={p.stockQty} unit={p.unit} compact />
        <div className="flex items-center justify-end gap-1">
          {onEditPrice && (
            <button
              onClick={() => onEditPrice(p)}
              className="relative z-10 rounded-sm p-1.5 text-subtle opacity-0 transition-opacity group-hover:opacity-100 hover:bg-sunken hover:text-ink focus-visible:opacity-100"
              aria-label={`Alterar valor de ${p.name}`}
              title="Alterar valor"
            >
              <PencilLine className="size-4" />
            </button>
          )}
          <span className="tabular text-[15px] font-semibold">{formatMoney(p.priceCents)}</span>
        </div>
        <div className="leading-tight">
          <div className="tabular">{formatDate(p.priceUpdatedAt)}</div>
          <div className="text-[12px] text-muted">{formatRelative(p.priceUpdatedAt)}</div>
        </div>
        <ChevronRight className="size-4 justify-self-end text-subtle group-hover:text-ink" aria-hidden />
      </div>
    </div>
  );
}

export function ProductCard({ product: p, href }: { product: ProductListItem; href: string }) {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-md border border-line bg-paper transition-colors hover:border-line-strong">
      <ProductThumb src={p.image?.md ?? p.image?.thumb} alt={p.name} className="aspect-square w-full" iconSize="size-7" />
      <div className="flex flex-1 flex-col p-3.5">
        <Link to={href} className="line-clamp-2 min-h-[2.6em] font-medium leading-snug after:absolute after:inset-0">
          {p.name}
        </Link>
        <span className="mt-1 text-[12.5px] text-muted">{p.sku}</span>
        <div className="mt-3 flex items-end justify-between gap-2 border-t border-line pt-3">
          <div>
            <div className="tabular text-[16px] font-semibold">{formatMoney(p.priceCents)}</div>
            <div className="text-[12px] text-muted">em {formatDate(p.priceUpdatedAt)}</div>
          </div>
          <StockIndicator status={p.stockStatus} qty={p.stockQty} unit={p.unit} compact />
        </div>
      </div>
    </div>
  );
}

export function ProductListSkeleton({ view }: { view: 'list' | 'grid' }) {
  if (view === 'grid') {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-md border border-line bg-paper">
            <Skeleton className="aspect-square w-full rounded-none" />
            <div className="space-y-2 p-3.5">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="mt-4 h-5 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-md border border-line bg-paper">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line p-3.5 last:border-0">
          <Skeleton className="size-14" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="hidden h-5 w-24 md:block" />
        </div>
      ))}
    </div>
  );
}
