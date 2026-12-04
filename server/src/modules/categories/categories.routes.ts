import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/connection.js';
import { canEdit } from '../../middleware/auth.js';
import { conflict, notFound } from '../../lib/errors.js';

const nameSchema = z.object({ name: z.string().trim().min(2, 'Informe o nome da categoria.').max(60) });
const idParam = z.coerce.number().int().positive();

export const categoriesRoutes = Router();

categoriesRoutes.get('/', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.name,
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'active') AS productCount
       FROM categories c ORDER BY c.name COLLATE NOCASE`,
    )
    .all();
  res.json(rows);
});

categoriesRoutes.post('/', canEdit, (req, res) => {
  const { name } = nameSchema.parse(req.body);
  if (db.prepare('SELECT 1 FROM categories WHERE name = ?').get(name)) throw conflict('Já existe uma categoria com esse nome.');
  const r = db.prepare('INSERT INTO categories (name) VALUES (?)').run(name);
  res.status(201).json({ id: Number(r.lastInsertRowid), name, productCount: 0 });
});

categoriesRoutes.put('/:id', canEdit, (req, res) => {
  const id = idParam.parse(req.params.id);
  const { name } = nameSchema.parse(req.body);
  const dup = db.prepare('SELECT id FROM categories WHERE name = ?').get(name) as { id: number } | undefined;
  if (dup && dup.id !== id) throw conflict('Já existe uma categoria com esse nome.');
  const r = db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(name, id);
  if (!r.changes) throw notFound('Categoria');
  res.json({ id, name });
});

categoriesRoutes.delete('/:id', canEdit, (req, res) => {
  const id = idParam.parse(req.params.id);
  const r = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  if (!r.changes) throw notFound('Categoria');
  res.status(204).end();
});
