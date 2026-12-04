import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { db } from '../../db/connection.js';
import { AppError, badRequest } from '../../lib/errors.js';
import { nowIso } from '../../lib/text.js';
import { toAuthUser, type UserRow } from './auth.types.js';

// Hash usado quando o e-mail nao existe, para o tempo de resposta ser igual (evita descobrir e-mails).
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 12);

const stmt = {
  byEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
  byId: db.prepare('SELECT * FROM users WHERE id = ?'),
  touchLogin: db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?'),
  setPassword: db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?'),
};

export const authService = {
  async login(email: string, password: string) {
    const row = stmt.byEmail.get(email) as UserRow | undefined;
    const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
    if (!row || !ok) throw new AppError(401, 'E-mail ou senha incorretos.');
    if (!row.active) throw new AppError(403, 'Usuário desativado. Fale com o administrador.');

    stmt.touchLogin.run(nowIso(), row.id);
    const token = jwt.sign({ sub: String(row.id), role: row.role }, env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: Math.round(env.SESSION_HOURS * 3600),
    });
    return { token, user: toAuthUser(row) };
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string) {
    const row = stmt.byId.get(userId) as UserRow | undefined;
    if (!row) throw new AppError(404, 'Usuário não encontrado.');
    if (!(await bcrypt.compare(currentPassword, row.password_hash))) throw badRequest('Senha atual incorreta.', { field: 'currentPassword' });
    if (currentPassword === newPassword) throw badRequest('A nova senha precisa ser diferente da atual.');
    stmt.setPassword.run(await bcrypt.hash(newPassword, 12), nowIso(), userId);
    return toAuthUser({ ...row, must_change_password: 0 });
  },
};
