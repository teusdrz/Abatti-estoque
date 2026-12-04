import { useState } from 'react';
import { Link, Outlet } from 'react-router';
import { Download, PackageSearch, Plus } from 'lucide-react';
import { productsApi } from '@/api/endpoints';
import type { ProductListItem } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Field';
import { useAuth } from '@/features/auth/AuthProvider';
import { formatNumber } from '@/lib/format';
import { canEdit } from '@/lib/permissions';
import { useProducts } from './hooks';
import { PriceDialog } from './PriceDialog';
import { ProductToolbar } from './ProductToolbar';
import { ProductCard, ProductListHeader, ProductListSkeleton, ProductRow } from './ProductRows';
import { PAGE_SIZES, useProductFilters } from './useProductFilters';

export function ProductsPage() {
  const { user } = useAuth();
  const editable = canEdit(user);
  const { filters, view, update, searchString } = useProductFilters();
  const { data, isPending, isError, error, refetch, isFetching } = useProducts(filters);
  const [priceTarget, setPriceTarget] = useState<ProductListItem | null>(null);

  const hrefFor = (id: number) => `/produtos/${id}${searchString ? `?${searchString}` : ''}`;
  const hasQuery = !!filters.search || !!filters.categoryId || filters.stock !== 'all' || filters.status !== 'active';

  return (
    <>
      <PageHeader
        title="Produtos"
        meta={data ? `${formatNumber(data.total)} ${data.total === 1 ? 'produto encontrado' : 'produtos encontrados'}` : 'Carregando…'}
        actions={
          <>
            <a href={productsApi.exportUrl(filters)} download>
              <Button variant="secondary" icon={<Download className="size-4" />}>
                <span className="hidden sm:inline">Exportar planilha</span>
                <span className="sm:hidden">Exportar</span>
              </Button>
            </a>
            {editable && (
              <Link to="/produtos/novo">
                <Button icon={<Plus className="size-4" />}>Cadastrar produto</Button>
              </Link>
            )}
          </>
        }
      />

      <ProductToolbar filters={filters} view={view} onChange={update} onViewChange={(v) => update({ view: v === 'list' ? undefined : v }, false)} />

      <section className="mt-5" aria-busy={isFetching}>
        {isError ? (
          <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
        ) : isPending ? (
          <ProductListSkeleton view={view} />
        ) : data.items.length === 0 ? (
          <div className="rounded-md border border-line bg-paper">
            <EmptyState
              icon={<PackageSearch className="size-5" />}
              title={hasQuery ? 'Nenhum produto com esses filtros' : 'Nenhum produto cadastrado'}
              description={hasQuery ? 'Revise a busca ou limpe os filtros para ver todos os produtos.' : 'Cadastre o primeiro produto com foto, valor e estoque.'}
              action={
                hasQuery ? (
                  <Button variant="secondary" onClick={() => update({ q: undefined, cat: undefined, stock: undefined, status: undefined })}>
                    Limpar filtros
                  </Button>
                ) : editable ? (
                  <Link to="/produtos/novo"><Button icon={<Plus className="size-4" />}>Cadastrar produto</Button></Link>
                ) : undefined
              }
            />
          </div>
        ) : view === 'grid' ? (
          <div className={`grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 ${isFetching ? 'opacity-60' : ''}`}>
            {data.items.map((p) => (
              <ProductCard key={p.id} product={p} href={hrefFor(p.id)} />
            ))}
          </div>
        ) : (
          <div className={`transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
            <div className="hidden md:block"><ProductListHeader /></div>
            <div className="overflow-hidden rounded-md border border-line bg-paper md:rounded-t-none md:border-t-0">
              {data.items.map((p) => (
                <ProductRow key={p.id} product={p} href={hrefFor(p.id)} onEditPrice={editable ? setPriceTarget : undefined} />
              ))}
            </div>
          </div>
        )}

        {data && data.items.length > 0 && (
          <div className="flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-2 text-[13px] text-muted">
              Itens por página
              <Select
                value={filters.pageSize}
                onChange={(e) => update({ size: Number(e.target.value) === 48 ? undefined : e.target.value })}
                className="w-20"
                aria-label="Itens por página"
              >
                {PAGE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </label>
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              pageSize={data.pageSize}
              onPageChange={(p) => {
                update({ page: p === 1 ? undefined : p }, false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        )}
      </section>

      {priceTarget && (
        <PriceDialog
          product={priceTarget}
          open={!!priceTarget}
          onOpenChange={(o) => !o && setPriceTarget(null)}
        />
      )}

      {/* Detalhe do produto abre como painel sobre a lista */}
      <Outlet />
    </>
  );
}
