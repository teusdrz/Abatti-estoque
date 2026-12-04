import type { NextFunction, Request, Response } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { AppError } from '../lib/errors.js';

/**
 * Protecao contra CSRF: requisicoes que alteram dados precisam vir da mesma origem
 * em que o sistema esta aberto. Complementa o cookie SameSite=Strict.
 */
export function sameOriginOnly(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (!origin) return next();
  const host = req.get('x-forwarded-host') ?? req.get('host');
  try {
    if (new URL(origin).host === host) return next();
  } catch {
    /* origem invalida */
  }
  next(new AppError(403, 'Origem da requisição não permitida.'));
}

/** Limita tentativas de login: 10 a cada 15 minutos por IP + e-mail. */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '')}:${String(req.body?.email ?? '').toLowerCase()}`,
  handler: (_req, _res, next) => next(new AppError(429, 'Muitas tentativas de acesso. Aguarde 15 minutos e tente novamente.')),
});

/** Limite geral da API para evitar abuso. */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
