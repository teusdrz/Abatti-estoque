import { api, toQuery } from './client';
import type {
  Category, DashboardData, ManagedUser, Paginated, PriceHistoryEntry, ProductDetail,
  ProductFilters, ProductInput, ProductListItem, Role, StockMovement, User,
} from './types';

export const authApi = {
  me: () => api<{ user: User }>('/auth/me'),
  login: (email: string, password: string) => api<{ user: User }>('/auth/login', { method: 'POST', json: { email, password } }),
  logout: () => api<void>('/auth/logout', { method: 'POST' }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api<{ user: User }>('/auth/change-password', { method: 'POST', json: { currentPassword, newPassword } }),
};

export const productsApi = {
  list: (f: ProductFilters) => api<Paginated<ProductListItem>>(`/products${toQuery(f)}`),
  get: (id: number) => api<ProductDetail>(`/products/${id}`),
  create: (data: ProductInput) => api<ProductDetail>('/products', { method: 'POST', json: data }),
  update: (id: number, data: ProductInput) => api<ProductDetail>(`/products/${id}`, { method: 'PUT', json: data }),
  updatePrice: (id: number, priceCents: number, reason: string | null) =>
    api<ProductDetail>(`/products/${id}/price`, { method: 'PATCH', json: { priceCents, reason } }),
  bulkPrices: (items: { id: number; priceCents: number }[], reason: string | null) =>
    api<{ updated: number; updatedAt: string }>('/products/prices/bulk', { method: 'POST', json: { items, reason } }),
  moveStock: (id: number, type: 'in' | 'out' | 'adjust', quantity: number, note: string | null) =>
    api<ProductDetail>(`/products/${id}/stock`, { method: 'POST', json: { type, quantity, note } }),
  priceHistory: (id: number) => api<PriceHistoryEntry[]>(`/products/${id}/price-history`),
  movements: (id: number) => api<StockMovement[]>(`/products/${id}/movements`),
  archive: (id: number) => api<void>(`/products/${id}/archive`, { method: 'POST' }),
  restore: (id: number) => api<ProductDetail>(`/products/${id}/restore`, { method: 'POST' }),
  remove: (id: number) => api<void>(`/products/${id}`, { method: 'DELETE' }),
  uploadImages: (id: number, files: File[]) => {
    const body = new FormData();
    files.forEach((f) => body.append('images', f));
    return api<ProductDetail>(`/products/${id}/images`, { method: 'POST', body });
  },
  removeImage: (id: number, imageId: number) => api<ProductDetail>(`/products/${id}/images/${imageId}`, { method: 'DELETE' }),
  setCover: (id: number, imageId: number) => api<ProductDetail>(`/products/${id}/images/${imageId}/cover`, { method: 'POST' }),
  exportUrl: (f: ProductFilters) => `/api/products/export.csv${toQuery({ ...f, page: undefined, pageSize: undefined })}`,
};

export const categoriesApi = {
  list: () => api<Category[]>('/categories'),
  create: (name: string) => api<Category>('/categories', { method: 'POST', json: { name } }),
  update: (id: number, name: string) => api<Category>(`/categories/${id}`, { method: 'PUT', json: { name } }),
  remove: (id: number) => api<void>(`/categories/${id}`, { method: 'DELETE' }),
};

export const usersApi = {
  list: () => api<ManagedUser[]>('/users'),
  create: (data: { name: string; email: string; role: Role; password: string }) => api<ManagedUser>('/users', { method: 'POST', json: data }),
  update: (id: number, data: { name: string; role: Role; active: boolean }) => api<ManagedUser>(`/users/${id}`, { method: 'PUT', json: data }),
  resetPassword: (id: number, password: string) => api<void>(`/users/${id}/reset-password`, { method: 'POST', json: { password } }),
};

export const dashboardApi = {
  get: () => api<DashboardData>('/dashboard'),
};
