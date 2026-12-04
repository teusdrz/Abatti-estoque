import { z } from 'zod';

const MAX_CENTS = 100_000_000_00; // R$ 100 milhoes

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

export const listQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  stock: z.enum(['all', 'ok', 'low', 'out']).default('all'),
  status: z.enum(['active', 'archived']).default('active'),
  sort: z.enum(['name', 'sku', 'price', 'priceUpdated', 'stock', 'created']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(48),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

export const productBaseSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(1, 'Informe o código (SKU).')
    .max(60)
    .regex(/^[A-Za-z0-9._\-/]+$/, 'Use apenas letras, números, ponto, hífen, barra ou sublinhado.'),
  name: z.string().trim().min(2, 'Informe o nome do produto.').max(160),
  description: z.string().trim().max(5000).default(''),
  categoryId: z.coerce.number().int().positive().nullish().transform((v) => v ?? null),
  unit: z.string().trim().min(1).max(10).default('un'),
  barcode: optionalText(60),
  location: optionalText(80),
  priceCents: z.number().int('Valor inválido.').min(0, 'O valor não pode ser negativo.').max(MAX_CENTS),
  costCents: z.number().int().min(0).max(MAX_CENTS).nullish().transform((v) => v ?? null),
  minStock: z.number().int().min(0).default(0),
});

export const createProductSchema = productBaseSchema.extend({
  initialStock: z.number().int().min(0).default(0),
});
export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = productBaseSchema.extend({
  priceReason: optionalText(200),
});
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const priceUpdateSchema = z.object({
  priceCents: z.number().int().min(0, 'O valor não pode ser negativo.').max(MAX_CENTS),
  reason: optionalText(200),
});

export const bulkPriceSchema = z.object({
  items: z
    .array(z.object({ id: z.number().int().positive(), priceCents: z.number().int().min(0).max(MAX_CENTS) }))
    .min(1, 'Nenhum valor alterado.')
    .max(2000),
  reason: optionalText(200),
});

export const stockMovementSchema = z
  .object({
    type: z.enum(['in', 'out', 'adjust']),
    quantity: z.number().int().min(0),
    note: optionalText(200),
  })
  .refine((v) => v.type === 'adjust' || v.quantity > 0, { message: 'A quantidade precisa ser maior que zero.', path: ['quantity'] });

export const idParam = z.coerce.number().int().positive();
