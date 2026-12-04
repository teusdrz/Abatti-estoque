/**
 * Migracoes do banco, aplicadas em ordem e uma unica vez.
 * Para evoluir o banco, adicione um novo item ao final da lista (nunca edite os antigos).
 */
export const migrations: { name: string; sql: string }[] = [
  {
    name: '001_initial_schema',
    sql: `
      CREATE TABLE users (
        id                    INTEGER PRIMARY KEY,
        name                  TEXT NOT NULL,
        email                 TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash         TEXT NOT NULL,
        role                  TEXT NOT NULL CHECK (role IN ('admin','editor','viewer')),
        active                INTEGER NOT NULL DEFAULT 1,
        must_change_password  INTEGER NOT NULL DEFAULT 0,
        last_login_at         TEXT,
        created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      );

      CREATE TABLE categories (
        id          INTEGER PRIMARY KEY,
        name        TEXT NOT NULL UNIQUE COLLATE NOCASE,
        created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      );

      CREATE TABLE products (
        id                INTEGER PRIMARY KEY,
        sku               TEXT NOT NULL UNIQUE COLLATE NOCASE,
        name              TEXT NOT NULL,
        description       TEXT NOT NULL DEFAULT '',
        category_id       INTEGER REFERENCES categories(id) ON DELETE SET NULL,
        unit              TEXT NOT NULL DEFAULT 'un',
        barcode           TEXT,
        location          TEXT,
        price_cents       INTEGER NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
        cost_cents        INTEGER CHECK (cost_cents IS NULL OR cost_cents >= 0),
        stock_qty         INTEGER NOT NULL DEFAULT 0,
        min_stock         INTEGER NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
        status            TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
        search_text       TEXT NOT NULL DEFAULT '',
        price_updated_at  TEXT,
        created_by        INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      );
      CREATE INDEX idx_products_status_name    ON products(status, name COLLATE NOCASE);
      CREATE INDEX idx_products_category       ON products(category_id);
      CREATE INDEX idx_products_price_updated  ON products(price_updated_at);
      CREATE INDEX idx_products_stock          ON products(stock_qty, min_stock);

      CREATE TABLE product_images (
        id          INTEGER PRIMARY KEY,
        product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        file_key    TEXT NOT NULL UNIQUE,
        width       INTEGER,
        height      INTEGER,
        position    INTEGER NOT NULL DEFAULT 0,
        created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      );
      CREATE INDEX idx_product_images_product ON product_images(product_id, position);

      CREATE TABLE price_history (
        id               INTEGER PRIMARY KEY,
        product_id       INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        old_price_cents  INTEGER,
        new_price_cents  INTEGER NOT NULL,
        reason           TEXT,
        changed_by       INTEGER REFERENCES users(id) ON DELETE SET NULL,
        changed_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      );
      CREATE INDEX idx_price_history_product ON price_history(product_id, changed_at DESC);
      CREATE INDEX idx_price_history_date    ON price_history(changed_at DESC);

      CREATE TABLE stock_movements (
        id             INTEGER PRIMARY KEY,
        product_id     INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        type           TEXT NOT NULL CHECK (type IN ('in','out','adjust')),
        quantity       INTEGER NOT NULL,
        balance_after  INTEGER NOT NULL,
        note           TEXT,
        created_by     INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      );
      CREATE INDEX idx_stock_movements_product ON stock_movements(product_id, created_at DESC);
      CREATE INDEX idx_stock_movements_date    ON stock_movements(created_at DESC);
    `,
  },
];
