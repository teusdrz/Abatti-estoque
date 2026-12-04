import { env } from '../../config/env.js';
import { db } from '../../db/connection.js';
import { badRequest, conflict, notFound } from '../../lib/errors.js';
import { deleteProductImageFiles, processProductImage } from '../../lib/images.js';
import { nowIso } from '../../lib/text.js';
import { toDetail, toListItem } from './products.mapper.js';
import { productsRepository as repo } from './products.repository.js';
import type { CreateProductInput, ListQuery, UpdateProductInput } from './products.schemas.js';

function getOrFail(id: number) {
  const row = repo.findById(id);
  if (!row) throw notFound('Produto');
  return row;
}

function assertSkuAvailable(sku: string, ignoreId?: number) {
  const existing = repo.findIdBySku(sku);
  if (existing && existing !== ignoreId) throw conflict(`O código "${sku}" já está em uso por outro produto.`);
}

function assertCategoryExists(categoryId: number | null) {
  if (categoryId === null) return;
  if (!db.prepare('SELECT 1 FROM categories WHERE id = ?').get(categoryId)) throw badRequest('Categoria inválida.');
}

export const productsService = {
  list(q: ListQuery) {
    const { rows, total } = repo.list(q);
    return {
      items: rows.map(toListItem),
      total,
      page: q.page,
      pageSize: q.pageSize,
      totalPages: Math.max(1, Math.ceil(total / q.pageSize)),
    };
  },

  get(id: number) {
    return toDetail(getOrFail(id), repo.images(id));
  },

  create(input: CreateProductInput, userId: number) {
    assertSkuAvailable(input.sku);
    assertCategoryExists(input.categoryId);
    const now = nowIso();

    const id = db.transaction(() => {
      const newId = repo.insert({ ...input, stockQty: input.initialStock, createdBy: userId, now });
      repo.insertPriceHistory(newId, null, input.priceCents, 'Cadastro do produto', userId, now);
      if (input.initialStock > 0) repo.insertMovement(newId, 'in', input.initialStock, input.initialStock, 'Estoque inicial', userId, now);
      return newId;
    })();

    return this.get(id);
  },

  update(id: number, input: UpdateProductInput, userId: number) {
    const current = getOrFail(id);
    assertSkuAvailable(input.sku, id);
    assertCategoryExists(input.categoryId);
    const now = nowIso();

    db.transaction(() => {
      repo.update(id, { ...input, now });
      if (input.priceCents !== current.price_cents) {
        repo.setPrice(id, input.priceCents, now);
        repo.insertPriceHistory(id, current.price_cents, input.priceCents, input.priceReason ?? 'Edição do produto', userId, now);
      }
    })();

    return this.get(id);
  },

  updatePrice(id: number, priceCents: number, reason: string | null, userId: number) {
    const current = getOrFail(id);
    if (current.price_cents === priceCents) throw badRequest('O novo valor é igual ao valor atual.');
    const now = nowIso();
    db.transaction(() => {
      repo.setPrice(id, priceCents, now);
      repo.insertPriceHistory(id, current.price_cents, priceCents, reason, userId, now);
    })();
    return this.get(id);
  },

  /** Atualiza varios valores de uma vez (tabela de valores). Tudo ou nada. */
  bulkUpdatePrices(items: { id: number; priceCents: number }[], reason: string | null, userId: number) {
    const now = nowIso();
    let updated = 0;
    db.transaction(() => {
      for (const item of items) {
        const current = repo.findById(item.id);
        if (!current) throw notFound(`Produto #${item.id}`);
        if (current.price_cents === item.priceCents) continue;
        repo.setPrice(item.id, item.priceCents, now);
        repo.insertPriceHistory(item.id, current.price_cents, item.priceCents, reason ?? 'Atualização da tabela de valores', userId, now);
        updated++;
      }
    })();
    return { updated, updatedAt: now };
  },

  moveStock(id: number, type: 'in' | 'out' | 'adjust', quantity: number, note: string | null, userId: number) {
    const now = nowIso();
    db.transaction(() => {
      const current = getOrFail(id);
      let balance = current.stock_qty;
      let delta = quantity;
      if (type === 'in') balance += quantity;
      if (type === 'out') {
        if (quantity > current.stock_qty) throw badRequest(`Saída maior que o saldo atual (${current.stock_qty} ${current.unit}).`);
        balance -= quantity;
      }
      if (type === 'adjust') {
        delta = quantity - current.stock_qty;
        balance = quantity;
        if (delta === 0) throw badRequest('O saldo informado é igual ao saldo atual.');
      }
      repo.setStock(id, balance, now);
      repo.insertMovement(id, type, delta, balance, note, userId, now);
    })();
    return this.get(id);
  },

  priceHistory(id: number) {
    getOrFail(id);
    return repo.priceHistory(id).map((h) => ({
      id: h.id,
      oldPriceCents: h.old_price_cents,
      newPriceCents: h.new_price_cents,
      reason: h.reason,
      changedAt: h.changed_at,
      userName: h.user_name,
    }));
  },

  movements(id: number) {
    getOrFail(id);
    return repo.movements(id).map((m) => ({
      id: m.id,
      type: m.type,
      quantity: m.quantity,
      balanceAfter: m.balance_after,
      note: m.note,
      createdAt: m.created_at,
      userName: m.user_name,
    }));
  },

  archive(id: number) {
    getOrFail(id);
    repo.setStatus(id, 'archived', nowIso());
  },

  restore(id: number) {
    getOrFail(id);
    repo.setStatus(id, 'active', nowIso());
    return this.get(id);
  },

  /** Exclusao definitiva (somente administrador). Remove tambem os arquivos de foto. */
  remove(id: number) {
    getOrFail(id);
    const images = repo.images(id);
    repo.delete(id);
    images.forEach((img) => deleteProductImageFiles(img.file_key));
  },

  async addImages(id: number, files: Express.Multer.File[]) {
    getOrFail(id);
    if (!files.length) throw badRequest('Selecione ao menos uma foto.');
    const existing = repo.images(id);
    if (existing.length + files.length > env.MAX_IMAGES_PER_PRODUCT) {
      throw badRequest(`Cada produto pode ter até ${env.MAX_IMAGES_PER_PRODUCT} fotos. Restam ${env.MAX_IMAGES_PER_PRODUCT - existing.length}.`);
    }

    const processed: Awaited<ReturnType<typeof processProductImage>>[] = [];
    try {
      for (const file of files) processed.push(await processProductImage(file.buffer));
    } catch (err) {
      processed.forEach((p) => deleteProductImageFiles(p.fileKey));
      throw err;
    }

    let position = existing.length ? Math.max(...existing.map((i) => i.position)) + 1 : 0;
    db.transaction(() => {
      for (const p of processed) repo.insertImage(id, p.fileKey, p.width, p.height, position++);
      db.prepare('UPDATE products SET updated_at = ? WHERE id = ?').run(nowIso(), id);
    })();
    return this.get(id);
  },

  removeImage(id: number, imageId: number) {
    const image = repo.images(id).find((i) => i.id === imageId);
    if (!image) throw notFound('Foto');
    repo.deleteImage(imageId);
    deleteProductImageFiles(image.file_key);
    return this.get(id);
  },

  setCover(id: number, imageId: number) {
    const images = repo.images(id);
    const target = images.find((i) => i.id === imageId);
    if (!target) throw notFound('Foto');
    const ordered = [target, ...images.filter((i) => i.id !== imageId)];
    db.transaction(() => ordered.forEach((img, idx) => repo.setImagePosition(img.id, idx)))();
    return this.get(id);
  },

  exportRows(q: Omit<ListQuery, 'page' | 'pageSize'>) {
    return repo.listAll(q);
  },
};
