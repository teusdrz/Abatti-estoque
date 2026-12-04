export type Role = 'admin' | 'editor' | 'viewer';
export type StockStatus = 'ok' | 'low' | 'out';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
}

export interface ManagedUser extends User {
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  productCount: number;
}

export interface ProductImage {
  id: number;
  width: number | null;
  height: number | null;
  thumb: string;
  md: string;
  lg: string;
}

export interface ProductListItem {
  id: number;
  sku: string;
  name: string;
  categoryId: number | null;
  categoryName: string | null;
  unit: string;
  priceCents: number;
  priceUpdatedAt: string | null;
  stockQty: number;
  minStock: number;
  stockStatus: StockStatus;
  status: 'active' | 'archived';
  image: { thumb: string; md: string } | null;
  updatedAt: string;
}

export interface ProductDetail extends ProductListItem {
  description: string;
  barcode: string | null;
  location: string | null;
  costCents: number | null;
  createdByName: string | null;
  createdAt: string;
  images: ProductImage[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ProductFilters {
  search?: string;
  categoryId?: number;
  stock?: 'all' | 'ok' | 'low' | 'out';
  status?: 'active' | 'archived';
  sort?: 'name' | 'sku' | 'price' | 'priceUpdated' | 'stock' | 'created';
  order?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface ProductInput {
  sku: string;
  name: string;
  description: string;
  categoryId: number | null;
  unit: string;
  barcode: string | null;
  location: string | null;
  priceCents: number;
  costCents: number | null;
  minStock: number;
  initialStock?: number;
  priceReason?: string | null;
}

export interface PriceHistoryEntry {
  id: number;
  oldPriceCents: number | null;
  newPriceCents: number;
  reason: string | null;
  changedAt: string;
  userName: string | null;
}

export interface StockMovement {
  id: number;
  type: 'in' | 'out' | 'adjust';
  quantity: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
  userName: string | null;
}

export interface DashboardData {
  totals: {
    products: number;
    units: number;
    stockValueCents: number;
    lowStock: number;
    outOfStock: number;
    withoutPhoto: number;
    priceChanges30d: number;
  };
  recentPrices: {
    id: number; productId: number; name: string; sku: string; oldPriceCents: number; newPriceCents: number;
    changedAt: string; userName: string | null; thumb: string | null;
  }[];
  lowStock: { id: number; name: string; sku: string; stockQty: number; minStock: number; unit: string; thumb: string | null }[];
}
