import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import type Database from 'better-sqlite3';
type DB = Database.Database;

const DEFAULT_CATEGORIES = ['Acessórios', 'Bolsas', 'Calçados', 'Roupas', 'Outros'];

/** Cria o administrador inicial e categorias basicas quando o banco esta vazio. */
export function bootstrapData(db: DB): void {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  if (count === 0) {
    const hash = bcrypt.hashSync(env.ADMIN_PASSWORD, 12);
    db.prepare(
      `INSERT INTO users (name, email, password_hash, role, must_change_password)
       VALUES (?, ?, ?, 'admin', 1)`,
    ).run(env.ADMIN_NAME, env.ADMIN_EMAIL, hash);
    console.log(`[db] administrador criado: ${env.ADMIN_EMAIL} (troque a senha no primeiro acesso)`);

    const insert = db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)');
    db.transaction(() => DEFAULT_CATEGORIES.forEach((name) => insert.run(name)))();
  }
}
