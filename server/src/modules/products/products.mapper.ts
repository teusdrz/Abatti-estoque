import { imageUrl } from '../../lib/images.js';
import type { ImageRow, ProductRow } from './products.repository.js';

export type StockStatus = 'ok' | 'low' | 'out';

export function stockStatus(qty: number, min: number): StockStatus {
  if (qty <= 0) return 'out';
  if (qty <= min) return 'low';
  return 'ok';
}

export function toListItem(r: ProductRow) {
  return {
    id: r.id,
    sku: r.sku,
    name: r.name,
    categoryId: r.category_id,
    categoryName: r.category_name,
    unit: r.unit,
    priceCents: r.price_cents,
    priceUpdatedAt: r.price_updated_at,
    stockQty: r.stock_qty,
    minStock: r.min_stock,
    stockStatus: stockStatus(r.stock_qty, r.min_stock),
    status: r.status,
    image: r.cover_key ? { thumb: imageUrl(r.cover_key, 'thumb'), md: imageUrl(r.cover_key, 'md') } : null,
    updatedAt: r.updated_at,
  };
}

export function toImage(i: ImageRow) {
  return {
    id: i.id,
    width: i.width,
    height: i.height,
    thumb: imageUrl(i.file_key, 'thumb'),
    md: imageUrl(i.file_key, 'md'),
    lg: imageUrl(i.file_key, 'lg'),
  };
}

export function toDetail(r: ProductRow, images: ImageRow[]) {
  return {
    ...toListItem(r),
    description: r.description,
    barcode: r.barcode,
    location: r.location,
    costCents: r.cost_cents,
    createdByName: r.created_by_name,
    createdAt: r.created_at,
    images: images.map(toImage),
  };
}
