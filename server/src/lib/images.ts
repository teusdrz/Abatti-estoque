import sharp, { type Metadata } from 'sharp';
import { randomUUID } from 'node:crypto';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { env } from '../config/env.js';
import { badRequest } from './errors.js';

/**
 * Cada foto enviada vira 3 arquivos WebP otimizados:
 *  - thumb: 320x320 recortado (listagens - leve, carrega rapido com 1000+ itens)
 *  - md:    ate 960px (tela de detalhe)
 *  - lg:    ate 1920px (zoom)
 */
const VARIANTS = {
  thumb: { width: 320, height: 320, fit: 'cover' as const, quality: 78 },
  md: { width: 960, height: 960, fit: 'inside' as const, quality: 82 },
  lg: { width: 1920, height: 1920, fit: 'inside' as const, quality: 85 },
};

export type ImageVariant = keyof typeof VARIANTS;

const productsDir = join(env.uploadsDir, 'products');
mkdirSync(productsDir, { recursive: true });

export function imageUrl(fileKey: string, variant: ImageVariant): string {
  return `/uploads/products/${fileKey}-${variant}.webp`;
}

export async function processProductImage(buffer: Buffer) {
  let meta: Metadata;
  try {
    meta = await sharp(buffer).metadata();
  } catch {
    throw badRequest('Arquivo de imagem inválido ou corrompido.');
  }
  if (!meta.format || !['jpeg', 'png', 'webp', 'heif', 'avif', 'gif', 'tiff'].includes(meta.format)) {
    throw badRequest('Formato de imagem não suportado. Use JPG, PNG, WEBP ou HEIC.');
  }

  const fileKey = randomUUID();
  let width = meta.width ?? null;
  let height = meta.height ?? null;

  for (const [variant, opts] of Object.entries(VARIANTS)) {
    const info = await sharp(buffer, { failOn: 'none' })
      .rotate()
      .resize({ width: opts.width, height: opts.height, fit: opts.fit, position: 'attention', withoutEnlargement: opts.fit === 'inside' })
      .webp({ quality: opts.quality })
      .toFile(join(productsDir, `${fileKey}-${variant}.webp`));
    if (variant === 'lg') {
      width = info.width;
      height = info.height;
    }
  }

  return { fileKey, width, height };
}

export function deleteProductImageFiles(fileKey: string): void {
  for (const variant of Object.keys(VARIANTS)) {
    rmSync(join(productsDir, `${fileKey}-${variant}.webp`), { force: true });
  }
}
