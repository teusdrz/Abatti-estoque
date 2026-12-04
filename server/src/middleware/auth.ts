import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { db } from '../db/connection.js';
import { AppError } from '../lib/errors.js';
import { toAuthUser, type Role, type UserRow } from '../modules/auth/auth.types.js';

export const SESSION_COOKIE = 'abatti_session';

const findActiveUser = db.prepare('SELECT * FROM users WHERE id = ? AND active = 1');

/**
 * Exige sessao valida. O token fica em cookie httpOnly (inacessivel a JavaScript),
 * e o usuario e reconsultado no banco para que desativacoes tenham efeito imediato.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return next(new AppError(401, 'Sessão expirada. Entre novamente.'));
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as { sub: string };
    const row = findActiveUser.get(Number(payload.sub)) as UserRow | undefined;
    if (!row) return next(new AppError(401, 'Sessão expirada. Entre novamente.'));
    req.user = toAuthUser(row);
    next();
  } catch {
    next(new AppError(401, 'Sessão expirada. Entre novamente.'));
  }
}

/** Bloqueia o uso do sistema ate que a senha provisoria seja trocada. */
export function requirePasswordChanged(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.mustChangePassword) return next(new AppError(403, 'Troque sua senha provisória para continuar.', { code: 'MUST_CHANGE_PASSWORD' }));
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'Você não tem permissão para esta ação.'));
    }
    next();
  };
}

/** Papeis que podem alterar produtos, valores e estoque. */
export const canEdit = requireRole('admin', 'editor');
export const adminOnly = requireRole('admin');
