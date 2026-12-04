import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif', 'image/gif'];

/** Recebe fotos em memoria; o conteudo real e validado e convertido em lib/images.ts. */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: env.MAX_IMAGES_PER_PRODUCT },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) cb(null, true);
    else cb(new AppError(400, `Arquivo "${file.originalname}" não é uma imagem suportada.`));
  },
});
