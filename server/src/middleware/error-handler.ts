import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, 'Rota não encontrada.'));
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || '_';
      fields[key] ??= issue.message;
    }
    return res.status(400).json({ error: 'Verifique os campos destacados.', fields });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }

  if (err instanceof multer.MulterError) {
    const messages: Record<string, string> = {
      LIMIT_FILE_SIZE: `Cada foto pode ter no máximo ${env.MAX_UPLOAD_MB} MB.`,
      LIMIT_FILE_COUNT: `Envie no máximo ${env.MAX_IMAGES_PER_PRODUCT} fotos por vez.`,
    };
    return res.status(400).json({ error: messages[err.code] ?? 'Falha no envio do arquivo.' });
  }

  const sqliteCode = (err as { code?: string })?.code;
  if (sqliteCode === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: 'Já existe um registro com esse valor.' });
  }

  console.error('[erro]', err);
  res.status(500).json({ error: 'Erro interno. Tente novamente em instantes.' });
}
