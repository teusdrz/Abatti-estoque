import type { ProductFilters } from './types';

/** Chaves de cache centralizadas: facilita invalidar dados apos alteracoes. */
export const qk = {
  me: ['me'] as const,
  products: ['products'] as const,
  productList: (f: ProductFilters) => ['products', 'list', f] as const,
  product: (id: number) => ['products', 'detail', id] as const,
  priceHistory: (id: number) => ['products', 'detail', id, 'prices'] as const,
  movements: (id: number) => ['products', 'detail', id, 'movements'] as const,
  categories: ['categories'] as const,
  users: ['users'] as const,
  dashboard: ['dashboard'] as const,
};
