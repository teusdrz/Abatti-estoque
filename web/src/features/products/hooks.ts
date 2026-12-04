import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { categoriesApi, productsApi } from '@/api/endpoints';
import { qk } from '@/api/query-keys';
import type { ProductDetail, ProductFilters } from '@/api/types';

export function useProducts(filters: ProductFilters) {
  return useQuery({
    queryKey: qk.productList(filters),
    queryFn: () => productsApi.list(filters),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: number | null) {
  return useQuery({
    queryKey: qk.product(id ?? 0),
    queryFn: () => productsApi.get(id!),
    enabled: !!id,
  });
}

export function usePriceHistory(id: number, enabled = true) {
  return useQuery({ queryKey: qk.priceHistory(id), queryFn: () => productsApi.priceHistory(id), enabled });
}

export function useMovements(id: number, enabled = true) {
  return useQuery({ queryKey: qk.movements(id), queryFn: () => productsApi.movements(id), enabled });
}

export function useCategories() {
  return useQuery({ queryKey: qk.categories, queryFn: categoriesApi.list, staleTime: 5 * 60_000 });
}

/** Atualiza o cache do produto e invalida listas/painel apos qualquer alteracao. */
export function useProductMutation<TArgs>(fn: (args: TArgs) => Promise<ProductDetail | void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (result) => {
      if (result && 'id' in result) queryClient.setQueryData(qk.product(result.id), result);
      queryClient.invalidateQueries({ queryKey: qk.products });
      queryClient.invalidateQueries({ queryKey: qk.dashboard });
      queryClient.invalidateQueries({ queryKey: qk.categories });
    },
  });
}
