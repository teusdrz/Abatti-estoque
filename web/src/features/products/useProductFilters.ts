import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { ProductFilters } from '@/api/types';

export type ViewMode = 'list' | 'grid';
export const PAGE_SIZES = [24, 48, 96] as const;

/**
 * Filtros guardados na URL: a busca sobrevive a recarregar a pagina, voltar
 * no navegador e pode ser compartilhada por link.
 */
export function useProductFilters() {
  const [params, setParams] = useSearchParams();

  const filters = useMemo<ProductFilters>(() => {
    const size = Number(params.get('size'));
    return {
      search: params.get('q') ?? undefined,
      categoryId: params.get('cat') ? Number(params.get('cat')) : undefined,
      stock: (params.get('stock') as ProductFilters['stock']) ?? 'all',
      status: (params.get('status') as ProductFilters['status']) ?? 'active',
      sort: (params.get('sort') as ProductFilters['sort']) ?? 'name',
      order: (params.get('order') as ProductFilters['order']) ?? 'asc',
      page: Math.max(1, Number(params.get('page')) || 1),
      pageSize: (PAGE_SIZES as readonly number[]).includes(size) ? size : 48,
    };
  }, [params]);

  const view: ViewMode = params.get('view') === 'grid' ? 'grid' : 'list';

  const update = useCallback(
    (patch: Record<string, string | number | undefined | null>, resetPage = true) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined || v === null || v === '' || v === 'all') next.delete(k);
            else next.set(k, String(v));
          }
          if (resetPage && !('page' in patch)) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const activeCount =
    (filters.categoryId ? 1 : 0) + (filters.stock !== 'all' ? 1 : 0) + (filters.status !== 'active' ? 1 : 0);

  return { filters, view, update, activeCount, searchString: params.toString() };
}
