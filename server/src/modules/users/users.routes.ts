import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../../db/connection.js';
import { adminOnly } from '../../middleware/auth.js';
import { badRequest, conflict, notFound } from '../../lib/errors.js';
import { nowIso } from '../../lib/text.js';
import { passwordRule } from '../auth/auth.schemas.js';

const roleSchema = z.enum(['admin', 'editor', 'viewer']);
const createSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome.').max(80),
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
  role: roleSchema,
  password: passwordRule,
});
const updateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  role: roleSchema,
  active: z.boolean(),
});
const resetSchema = z.object({ password: passwordRule });
const idParam = z.coerce.number().int().positive();

const SELECT = `SELECT id, name, email, role, active, must_change_password AS mustChangePassword,
  last_login_at AS lastLoginAt, created_at AS createdAt FROM users`;

const mapUser = (u: Record<string, unknown>) => ({ ...u, active: u.active === 1, mustChangePassword: u.mustChangePassword === 1 });

function activeAdmins(excludeId: number) {
  return (db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND active = 1 AND id != ?").get(excludeId) as { n: number }).n;
}

export const usersRoutes = Router();
usersRoutes.use(adminOnly);

usersRoutes.get('/', (_req, res) => {
  res.json((db.prepare(`${SELECT} ORDER BY active DESC, name COLLATE NOCASE`).all() as Record<string, unknown>[]).map(mapUser));
});

usersRoutes.post('/', async (req, res) => {
  const data = createSchema.parse(req.body);
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(data.email)) throw conflict('Já existe um usuário com esse e-mail.');
  const hash = await bcrypt.hash(data.password, 12);
  const r = db
    .prepare('INSERT INTO users (name, email, password_hash, role, must_change_password) VALUES (?,?,?,?,1)')
    .run(data.name, data.email, hash, data.role);
  res.status(201).json(mapUser(db.prepare(`${SELECT} WHERE id = ?`).get(r.lastInsertRowid) as Record<string, unknown>));
});

usersRoutes.put('/:id', (req, res) => {
  const id = idParam.parse(req.params.id);
  const data = updateSchema.parse(req.body);
  const current = db.prepare('SELECT role, active FROM users WHERE id = ?').get(id) as { role: string; active: number } | undefined;
  if (!current) throw notFound('Usuário');
  const losingAdmin = current.role === 'admin' && current.active === 1 && (data.role !== 'admin' || !data.active);
  if (losingAdmin && activeAdmins(id) === 0) throw badRequest('O sistema precisa de ao menos um administrador ativo.');
  if (id === req.user!.id && !data.active) throw badRequest('Você não pode desativar o próprio usuário.');
  db.prepare('UPDATE users SET name = ?, role = ?, active = ?, updated_at = ? WHERE id = ?').run(data.name, data.role, data.active ? 1 : 0, nowIso(), id);
  res.json(mapUser(db.prepare(`${SELECT} WHERE id = ?`).get(id) as Record<string, unknown>));
});

usersRoutes.post('/:id/reset-password', async (req, res) => {
  const id = idParam.parse(req.params.id);
  const { password } = resetSchema.parse(req.body);
  const r = db
    .prepare('UPDATE users SET password_hash = ?, must_change_password = 1, updated_at = ? WHERE id = ?')
    .run(await bcrypt.hash(password, 12), nowIso(), id);
  if (!r.changes) throw notFound('Usuário');
  res.status(204).end();
});
