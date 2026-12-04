import { config } from 'dotenv';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { z } from 'zod';

/** Raiz da pasta server/ (funciona tanto em src/ com tsx quanto em dist/ compilado). */
export const SERVER_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

// Primeira execucao: cria server/.env com chave de sessao e senha inicial aleatorias.
const envFile = resolve(SERVER_ROOT, '.env');
const exampleFile = resolve(SERVER_ROOT, '.env.example');
if (!existsSync(envFile) && existsSync(exampleFile)) {
  const secret = randomBytes(48).toString('hex');
  const adminPassword = randomBytes(24).toString('base64url');
  const example = readFileSync(exampleFile, 'utf8')
    .replace('JWT_SECRET=change_me', `JWT_SECRET=${secret}`)
    .replace('ADMIN_PASSWORD=', `ADMIN_PASSWORD=${adminPassword}`);
  writeFileSync(envFile, example);
  console.log('[setup] server/.env criado com chave de sessao e senha inicial aleatorias.');
}

config({ path: envFile, quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET precisa ter ao menos 32 caracteres. Rode "npm install" ou edite server/.env'),
  SESSION_HOURS: z.coerce.number().positive().default(10),
  COOKIE_SECURE: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  DATABASE_PATH: z.string().default('./data/abatti.db'),
  UPLOADS_DIR: z.string().default('./storage/uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(10),
  MAX_IMAGES_PER_PRODUCT: z.coerce.number().int().positive().default(8),
  ADMIN_NAME: z.string().default('Administrador'),
  ADMIN_EMAIL: z.string().email().default('admin@abatti.com.br'),
  ADMIN_PASSWORD: z.string().min(16, 'ADMIN_PASSWORD precisa ter ao menos 16 caracteres. Configure server/.env'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Configuracao invalida em server/.env:');
  for (const issue of parsed.error.issues) console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
  databasePath: resolve(SERVER_ROOT, parsed.data.DATABASE_PATH),
  uploadsDir: resolve(SERVER_ROOT, parsed.data.UPLOADS_DIR),
  webDistDir: resolve(SERVER_ROOT, '..', 'web', 'dist'),
};
