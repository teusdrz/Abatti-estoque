import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { env } from '../config/env.js';
import { bootstrapData } from './bootstrap.js';
import { runMigrations } from './migrate.js';

mkdirSync(dirname(env.databasePath), { recursive: true });

/**
 * Conexao unica com o SQLite.
 * WAL permite leituras simultaneas enquanto ha escrita, mantendo a listagem rapida
 * mesmo com milhares de produtos.
 */
export const db = new Database(env.databasePath);
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
db.pragma('cache_size = -20000');



// Banco sempre pronto antes de qualquer modulo preparar consultas.
runMigrations(db);
bootstrapData(db);
