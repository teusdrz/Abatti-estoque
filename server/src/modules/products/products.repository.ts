import { db } from '../../db/connection.js';
import { escapeLike, normalizeSearch } from '../../lib/text.js';
import type { ListQuery } from './products.schemas.js';

export interface ProductRow {
  id: number;
  sku: string;
  name: string;
  description: string;
  category_id: number | null;
  category_name: string | null;
  unit: string;
  barcode: string | null;
  location: string | null;
  price_cents: number;
  cost_cents: number | null;
  stock_qty: number;
  min_stock: number;
  status: 'active' | 'archived';
  price_updated_at: string | null;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
  cover_key: string | null;
}

export interface ImageRow {
  id: number;
  product_id: number;
  file_key: string;
  width: number | null;
  height: number | null;
  position: number;
}

const SELECT_PRODUCT = `
  SELECT p.*, c.name AS category_name, u.name AS created_by_name,
    (SELECT i.file_key FROM product_images i WHERE i.product_id = p.id ORDER BY i.position, i.id LIMIT 1) AS cover_key
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN users u ON u.id = p.created_by`;

const SORT_COLUMNS: Record<ListQuery['sort'], string> = {
  name: 'p.name COLLATE NOCASE',
  sku: 'p.sku COLLATE NOCASE',
  price: 'p.price_cents',
  priceUpdated: 'COALESCE(p.price_updated_at, p.created_at)',
  stock: 'p.stock_qty',
  created: 'p.created_at',
};

/** Monta o WHERE da listagem com parametros (nunca concatena valores do usuario). */
function buildFilters(q: Omit<ListQuery, 'page' | 'pageSize' | 'sort' | 'order'>) {
  const where: string[] = ['p.status = @status'];
  const params: Record<string, unknown> = { status: q.status };

  if (q.search) {
    normalizeSearch(q.search)
      .split(' ')
      .filter(Boolean)
      .slice(0, 6)
      .forEach((term, i) => {
        where.push(`p.search_text LIKE @t${i} ESCAPE '\\'`);
        params[`t${i}`] = `%${escapeLike(term)}%`;
      });
  }
  if (q.categoryId) {
    where.push('p.category_id = @categoryId');
    params.categoryId = q.categoryId;
  }
  if (q.stock === 'out') where.push('p.stock_qty <= 0');
  if (q.stock === 'low') where.push('p.stock_qty > 0 AND p.stock_qty <= p.min_stock');
  if (q.stock === 'ok') where.push('p.stock_qty > p.min_stock');

  return { sql: `WHERE ${where.join(' AND ')}`, params };
}

export const productsRepository = {
  list(q: ListQuery) {
    const { sql, params } = buildFilters(q);
    const order = `${SORT_COLUMNS[q.sort]} ${q.order === 'desc' ? 'DESC' : 'ASC'}, p.id ASC`;
    const total = (db.prepare(`SELECT COUNT(*) AS n FROM products p ${sql}`).get(params) as { n: number }).n;
    const rows = db
      .prepare(`${SELECT_PRODUCT} ${sql} ORDER BY ${order} LIMIT @limit OFFSET @offset`)
      .all({ ...params, limit: q.pageSize, offset: (q.page - 1) * q.pageSize }) as ProductRow[];
    return { rows, total };
  },

  listAll(q: Omit<ListQuery, 'page' | 'pageSize'>) {
    const { sql, params } = buildFilters(q);
    const order = `${SORT_COLUMNS[q.sort]} ${q.order === 'desc' ? 'DESC' : 'ASC'}, p.id ASC`;
    return db.prepare(`${SELECT_PRODUCT} ${sql} ORDER BY ${order}`).all(params) as ProductRow[];
  },

  findById(id: number) {
    return db.prepare(`${SELECT_PRODUCT} WHERE p.id = ?`).get(id) as ProductRow | undefined;
  },

  findIdBySku(sku: string) {
    return (db.prepare('SELECT id FROM products WHERE sku = ?').get(sku) as { id: number } | undefined)?.id;
  },

  insert(data: {
    sku: string; name: string; description: string; categoryId: number | null; unit: string;
    barcode: string | null; location: string | null; priceCents: number; costCents: number | null;
    minStock: number; stockQty: number; createdBy: number; now: string;
  }) {
    const result = db
      .prepare(
        `INSERT INTO products (sku, name, description, category_id, unit, barcode, location, price_cents, cost_cents,
          min_stock, stock_qty, search_text, price_updated_at, created_by, created_at, updated_at)
         VALUES (@sku, @name, @description, @categoryId, @unit, @barcode, @location, @priceCents, @costCents,
          @minStock, @stockQty, @searchText, @now, @createdBy, @now, @now)`,
      )
      .run({ ...data, searchText: buildSearchText(data) });
    return Number(result.lastInsertRowid);
  },

  update(id: number, data: {
    sku: string; name: string; description: string; categoryId: number | null; unit: string;
    barcode: string | null; location: string | null; costCents: number | null; minStock: number; now: string;
  }) {
    db.prepare(
      `UPDATE products SET sku=@sku, name=@name, description=@description, category_id=@categoryId, unit=@unit,
        barcode=@barcode, location=@location, cost_cents=@costCents, min_stock=@minStock,
        search_text=@searchText, updated_at=@now
       WHERE id=@id`,
    ).run({ ...data, id, searchText: buildSearchText(data) });
  },

  setPrice(id: number, priceCents: number, now: string) {
    db.prepare('UPDATE products SET price_cents = ?, price_updated_at = ?, updated_at = ? WHERE id = ?').run(priceCents, now, now, id);
  },

  setStock(id: number, qty: number, now: string) {
    db.prepare('UPDATE products SET stock_qty = ?, updated_at = ? WHERE id = ?').run(qty, now, id);
  },

  setStatus(id: number, status: 'active' | 'archived', now: string) {
    db.prepare('UPDATE products SET status = ?, updated_at = ? WHERE id = ?').run(status, now, id);
  },

  delete(id: number) {
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
  },

  insertPriceHistory(productId: number, oldCents: number | null, newCents: number, reason: string | null, userId: number, now: string) {
    db.prepare(
      'INSERT INTO price_history (product_id, old_price_cents, new_price_cents, reason, changed_by, changed_at) VALUES (?,?,?,?,?,?)',
    ).run(productId, oldCents, newCents, reason, userId, now);
  },

  priceHistory(productId: number, limit = 100) {
    return db
      .prepare(
        `SELECT h.id, h.old_price_cents, h.new_price_cents, h.reason, h.changed_at, u.name AS user_name
         FROM price_history h LEFT JOIN users u ON u.id = h.changed_by
         WHERE h.product_id = ? ORDER BY h.changed_at DESC, h.id DESC LIMIT ?`,
      )
      .all(productId, limit) as {
        id: number; old_price_cents: number | null; new_price_cents: number; reason: string | null; changed_at: string; user_name: string | null;
      }[];
  },

  insertMovement(productId: number, type: string, quantity: number, balanceAfter: number, note: string | null, userId: number, now: string) {
    db.prepare(
      'INSERT INTO stock_movements (product_id, type, quantity, balance_after, note, created_by, created_at) VALUES (?,?,?,?,?,?,?)',
    ).run(productId, type, quantity, balanceAfter, note, userId, now);
  },

  movements(productId: number, limit = 100) {
    return db
      .prepare(
        `SELECT m.id, m.type, m.quantity, m.balance_after, m.note, m.created_at, u.name AS user_name
         FROM stock_movements m LEFT JOIN users u ON u.id = m.created_by
         WHERE m.product_id = ? ORDER BY m.created_at DESC, m.id DESC LIMIT ?`,
      )
      .all(productId, limit) as {
        id: number; type: 'in' | 'out' | 'adjust'; quantity: number; balance_after: number; note: string | null; created_at: string; user_name: string | null;
      }[];
  },

  images(productId: number) {
    return db.prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY position, id').all(productId) as ImageRow[];
  },

  insertImage(productId: number, fileKey: string, width: number | null, height: number | null, position: number) {
    db.prepare('INSERT INTO product_images (product_id, file_key, width, height, position) VALUES (?,?,?,?,?)').run(
      productId, fileKey, width, height, position,
    );
  },

  deleteImage(imageId: number) {
    db.prepare('DELETE FROM product_images WHERE id = ?').run(imageId);
  },

  setImagePosition(imageId: number, position: number) {
    db.prepare('UPDATE product_images SET position = ? WHERE id = ?').run(position, imageId);
  },
};

function buildSearchText(d: { name: string; sku: string; barcode: string | null }) {
  return normalizeSearch(`${d.name} ${d.sku} ${d.barcode ?? ''}`);
}
