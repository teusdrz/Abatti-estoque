import { Router } from 'express';
import { db } from '../../db/connection.js';
import { imageUrl } from '../../lib/images.js';

export const dashboardRoutes = Router();

const COVER = `(SELECT i.file_key FROM product_images i WHERE i.product_id = p.id ORDER BY i.position, i.id LIMIT 1)`;

dashboardRoutes.get('/', (_req, res) => {
  const totals = db
    .prepare(
      `SELECT
         COUNT(*) AS products,
         COALESCE(SUM(CASE WHEN stock_qty > 0 THEN stock_qty ELSE 0 END), 0) AS units,
         COALESCE(SUM(CASE WHEN stock_qty > 0 THEN stock_qty * price_cents ELSE 0 END), 0) AS stockValueCents,
         SUM(CASE WHEN stock_qty > 0 AND stock_qty <= min_stock THEN 1 ELSE 0 END) AS lowStock,
         SUM(CASE WHEN stock_qty <= 0 THEN 1 ELSE 0 END) AS outOfStock,
         SUM(CASE WHEN NOT EXISTS (SELECT 1 FROM product_images i WHERE i.product_id = products.id) THEN 1 ELSE 0 END) AS withoutPhoto
       FROM products WHERE status = 'active'`,
    )
    .get() as Record<string, number>;

  const priceChanges30d = (db
    .prepare(`SELECT COUNT(*) AS n FROM price_history WHERE old_price_cents IS NOT NULL AND changed_at >= ?`)
    .get(new Date(Date.now() - 30 * 86400000).toISOString()) as { n: number }).n;

  const recentPrices = (db
    .prepare(
      `SELECT h.id, h.product_id AS productId, p.name, p.sku, h.old_price_cents AS oldPriceCents, h.new_price_cents AS newPriceCents,
         h.changed_at AS changedAt, u.name AS userName, ${COVER} AS coverKey
       FROM price_history h JOIN products p ON p.id = h.product_id LEFT JOIN users u ON u.id = h.changed_by
       WHERE h.old_price_cents IS NOT NULL
       ORDER BY h.changed_at DESC, h.id DESC LIMIT 8`,
    )
    .all() as Record<string, unknown>[]).map(({ coverKey, ...r }) => ({ ...r, thumb: coverKey ? imageUrl(String(coverKey), 'thumb') : null }));

  const lowStock = (db
    .prepare(
      `SELECT p.id, p.name, p.sku, p.stock_qty AS stockQty, p.min_stock AS minStock, p.unit, ${COVER} AS coverKey
       FROM products p WHERE p.status = 'active' AND p.stock_qty <= p.min_stock
       ORDER BY p.stock_qty ASC, p.name LIMIT 8`,
    )
    .all() as Record<string, unknown>[]).map(({ coverKey, ...r }) => ({ ...r, thumb: coverKey ? imageUrl(String(coverKey), 'thumb') : null }));

  res.json({ totals: { ...totals, priceChanges30d }, recentPrices, lowStock });
});
