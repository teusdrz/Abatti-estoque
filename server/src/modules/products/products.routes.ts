import { Router } from 'express';
import { adminOnly, canEdit } from '../../middleware/auth.js';
import { imageUpload } from '../../middleware/upload.js';
import { toCsv } from '../../lib/csv.js';
import {
  bulkPriceSchema, createProductSchema, idParam, listQuerySchema,
  priceUpdateSchema, stockMovementSchema, updateProductSchema,
} from './products.schemas.js';
import { productsService as service } from './products.service.js';

export const productsRoutes = Router();

const brl = (cents: number | null) => (cents === null ? '' : (cents / 100).toFixed(2).replace('.', ','));

productsRoutes.get('/', (req, res) => {
  res.json(service.list(listQuerySchema.parse(req.query)));
});

productsRoutes.get('/export.csv', (req, res) => {
  const { page: _p, pageSize: _s, ...q } = listQuerySchema.parse(req.query);
  const rows = service.exportRows(q);
  const csv = toCsv(
    ['SKU', 'Produto', 'Categoria', 'Unidade', 'Valor (R$)', 'Custo (R$)', 'Estoque', 'Estoque mínimo', 'Localização', 'Código de barras', 'Valor atualizado em'],
    rows.map((r) => [
      r.sku, r.name, r.category_name, r.unit, brl(r.price_cents), brl(r.cost_cents), r.stock_qty, r.min_stock,
      r.location, r.barcode, r.price_updated_at ? new Date(r.price_updated_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '',
    ]),
  );
  const date = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="abatti-produtos-${date}.csv"`);
  res.send(csv);
});

productsRoutes.post('/prices/bulk', canEdit, (req, res) => {
  const { items, reason } = bulkPriceSchema.parse(req.body);
  res.json(service.bulkUpdatePrices(items, reason, req.user!.id));
});

productsRoutes.get('/:id', (req, res) => {
  res.json(service.get(idParam.parse(req.params.id)));
});

productsRoutes.post('/', canEdit, (req, res) => {
  res.status(201).json(service.create(createProductSchema.parse(req.body), req.user!.id));
});

productsRoutes.put('/:id', canEdit, (req, res) => {
  res.json(service.update(idParam.parse(req.params.id), updateProductSchema.parse(req.body), req.user!.id));
});

productsRoutes.patch('/:id/price', canEdit, (req, res) => {
  const { priceCents, reason } = priceUpdateSchema.parse(req.body);
  res.json(service.updatePrice(idParam.parse(req.params.id), priceCents, reason, req.user!.id));
});

productsRoutes.post('/:id/stock', canEdit, (req, res) => {
  const { type, quantity, note } = stockMovementSchema.parse(req.body);
  res.json(service.moveStock(idParam.parse(req.params.id), type, quantity, note, req.user!.id));
});

productsRoutes.get('/:id/price-history', (req, res) => {
  res.json(service.priceHistory(idParam.parse(req.params.id)));
});

productsRoutes.get('/:id/movements', (req, res) => {
  res.json(service.movements(idParam.parse(req.params.id)));
});

productsRoutes.post('/:id/archive', canEdit, (req, res) => {
  service.archive(idParam.parse(req.params.id));
  res.status(204).end();
});

productsRoutes.post('/:id/restore', canEdit, (req, res) => {
  res.json(service.restore(idParam.parse(req.params.id)));
});

productsRoutes.delete('/:id', adminOnly, (req, res) => {
  service.remove(idParam.parse(req.params.id));
  res.status(204).end();
});

productsRoutes.post('/:id/images', canEdit, imageUpload.array('images'), async (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  res.json(await service.addImages(idParam.parse(req.params.id), files));
});

productsRoutes.delete('/:id/images/:imageId', canEdit, (req, res) => {
  res.json(service.removeImage(idParam.parse(req.params.id), idParam.parse(req.params.imageId)));
});

productsRoutes.post('/:id/images/:imageId/cover', canEdit, (req, res) => {
  res.json(service.setCover(idParam.parse(req.params.id), idParam.parse(req.params.imageId)));
});
