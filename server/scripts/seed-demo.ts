/**
 * Gera produtos de demonstracao para testar o sistema em escala.
 * Uso: npm run seed:demo            (600 produtos)
 *      npm run seed:demo -- 1000    (quantidade personalizada)
 * As fotos geradas sao ilustracoes neutras; substitua pelas fotos reais pelo proprio sistema.
 */
import sharp from 'sharp';
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { env } from '../src/config/env.js';
import { db } from '../src/db/connection.js';
import { processProductImage } from '../src/lib/images.js';
import { normalizeSearch } from '../src/lib/text.js';

const TOTAL = Number(process.argv[2] ?? 600);

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(arr: T[]) => arr[rand(arr.length)]!;

const TYPES: { name: string; category: string; shape: 'bag' | 'shoe' | 'round' | 'garment' | 'belt'; base: [number, number] }[] = [
  { name: 'Bolsa tote', category: 'Bolsas', shape: 'bag', base: [690, 2490] },
  { name: 'Bolsa transversal', category: 'Bolsas', shape: 'bag', base: [490, 1890] },
  { name: 'Clutch', category: 'Bolsas', shape: 'bag', base: [390, 1290] },
  { name: 'Scarpin', category: 'Calçados', shape: 'shoe', base: [490, 1490] },
  { name: 'Mocassim', category: 'Calçados', shape: 'shoe', base: [590, 1690] },
  { name: 'Sandália', category: 'Calçados', shape: 'shoe', base: [390, 1190] },
  { name: 'Bota cano curto', category: 'Calçados', shape: 'shoe', base: [790, 2190] },
  { name: 'Blazer', category: 'Roupas', shape: 'garment', base: [890, 2690] },
  { name: 'Camisa', category: 'Roupas', shape: 'garment', base: [290, 890] },
  { name: 'Vestido midi', category: 'Roupas', shape: 'garment', base: [590, 1990] },
  { name: 'Calça alfaiataria', category: 'Roupas', shape: 'garment', base: [490, 1290] },
  { name: 'Cinto', category: 'Acessórios', shape: 'belt', base: [190, 690] },
  { name: 'Carteira', category: 'Acessórios', shape: 'bag', base: [190, 790] },
  { name: 'Óculos de sol', category: 'Acessórios', shape: 'round', base: [490, 1490] },
  { name: 'Lenço', category: 'Acessórios', shape: 'garment', base: [190, 590] },
];
const LINES = ['Milano', 'Firenze', 'Verona', 'Siena', 'Lucca', 'Torino', 'Como', 'Capri', 'Parma', 'Genova'];
const MATERIALS = ['couro legítimo', 'camurça', 'verniz', 'linho', 'seda', 'algodão egípcio', 'lã fria', 'couro texturizado'];
const COLORS: [string, string][] = [
  ['Preto', '#1d1d1f'], ['Off-white', '#ece8df'], ['Caramelo', '#a8693a'], ['Marinho', '#25324a'],
  ['Areia', '#cdb894'], ['Vinho', '#5e1f2b'], ['Grafite', '#4a4a4f'], ['Verde oliva', '#59603f'], ['Conhaque', '#7a4428'],
];
const LOCATIONS = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'D1', 'Vitrine'];

function shapeSvg(shape: string, color: string) {
  const shadow = '<ellipse cx="400" cy="690" rx="230" ry="26" fill="#000" opacity=".10"/>';
  const shapes: Record<string, string> = {
    bag: `<path d="M300 300 Q300 200 400 200 Q500 200 500 300" fill="none" stroke="${color}" stroke-width="22"/><path d="M200 320 H600 L640 680 H160 Z" fill="${color}"/><rect x="370" y="380" width="60" height="26" rx="4" fill="#c9a96e"/>`,
    shoe: `<path d="M150 560 Q160 460 260 450 L420 430 Q520 420 600 470 L660 520 Q690 560 660 600 L170 610 Q140 600 150 560 Z" fill="${color}"/><rect x="600" y="600" width="40" height="80" fill="${color}"/>`,
    round: `<circle cx="290" cy="440" r="110" fill="${color}"/><circle cx="510" cy="440" r="110" fill="${color}"/><rect x="380" y="420" width="40" height="18" fill="${color}"/>`,
    garment: `<path d="M300 180 L360 160 Q400 200 440 160 L500 180 L620 260 L570 360 L520 330 L520 660 H280 L280 330 L230 360 L180 260 Z" fill="${color}"/>`,
    belt: `<rect x="120" y="400" width="560" height="70" rx="8" fill="${color}"/><rect x="330" y="385" width="110" height="100" rx="10" fill="none" stroke="#c9a96e" stroke-width="16"/>`,
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f3f1"/><stop offset="1" stop-color="#e2e2df"/></linearGradient></defs>
    <rect width="800" height="800" fill="url(#g)"/>${shadow}${shapes[shape]}</svg>`;
}

async function buildImagePool() {
  const pool = new Map<string, string>();
  for (const t of TYPES) {
    for (const [colorName, hex] of COLORS) {
      const key = `${t.shape}:${colorName}`;
      if (pool.has(key)) continue;
      const { fileKey } = await processProductImage(await sharp(Buffer.from(shapeSvg(t.shape, hex))).png().toBuffer());
      pool.set(key, fileKey);
    }
  }
  return pool;
}

function cloneImage(sourceKey: string) {
  const dir = join(env.uploadsDir, 'products');
  const key = randomUUID();
  for (const v of ['thumb', 'md', 'lg']) copyFileSync(join(dir, `${sourceKey}-${v}.webp`), join(dir, `${key}-${v}.webp`));
  return key;
}

async function main() {
  console.log(`Gerando ${TOTAL} produtos de demonstração...`);
  const pool = await buildImagePool();
  const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1").get() as { id: number };
  const categories = new Map(
    (db.prepare('SELECT id, name FROM categories').all() as { id: number; name: string }[]).map((c) => [c.name, c.id]),
  );
  const start = (db.prepare('SELECT COUNT(*) AS n FROM products').get() as { n: number }).n;

  const insertProduct = db.prepare(`INSERT INTO products
    (sku, name, description, category_id, unit, location, price_cents, cost_cents, stock_qty, min_stock, search_text, price_updated_at, created_by, created_at, updated_at)
    VALUES (@sku,@name,@description,@categoryId,'un',@location,@price,@cost,@stock,@min,@search,@priceUpdated,@by,@created,@created)`);
  const insertHistory = db.prepare('INSERT INTO price_history (product_id, old_price_cents, new_price_cents, reason, changed_by, changed_at) VALUES (?,?,?,?,?,?)');
  const insertImage = db.prepare('INSERT INTO product_images (product_id, file_key, width, height, position) VALUES (?,?,800,800,0)');
  const insertMove = db.prepare("INSERT INTO stock_movements (product_id, type, quantity, balance_after, note, created_by, created_at) VALUES (?, 'in', ?, ?, 'Estoque inicial', ?, ?)");

  db.transaction(() => {
    for (let i = 0; i < TOTAL; i++) {
      const t = pick(TYPES);
      const [colorName] = pick(COLORS);
      const material = pick(MATERIALS);
      const line = pick(LINES);
      const name = `${t.name} ${line} ${material} ${colorName.toLowerCase()}`;
      const sku = `AB-${String(start + i + 1).padStart(5, '0')}`;
      const price = (t.base[0] + rand(t.base[1] - t.base[0])) * 100 + 90;
      const created = new Date(Date.now() - (120 + rand(200)) * 86400000).toISOString();
      const changed = Math.random() < 0.6;
      const priceUpdated = changed ? new Date(Date.now() - rand(110) * 86400000 - rand(86400000)).toISOString() : created;
      const min = pick([2, 3, 5, 5, 8, 10]);
      const stock = Math.random() < 0.06 ? 0 : Math.random() < 0.12 ? 1 + rand(min) : min + rand(60);

      const id = Number(insertProduct.run({
        sku, name,
        description: `${t.name} da linha ${line}, confeccionado em ${material}. Acabamento artesanal, ferragens banhadas e costura reforçada. Cor ${colorName.toLowerCase()}.`,
        categoryId: categories.get(t.category) ?? null,
        location: `${pick(LOCATIONS)}-${1 + rand(12)}`,
        price, cost: Math.round(price * (0.38 + Math.random() * 0.15)), stock, min,
        search: normalizeSearch(`${name} ${sku}`), priceUpdated, by: admin.id, created,
      }).lastInsertRowid);

      const oldPrice = Math.round((price * (0.85 + Math.random() * 0.1)) / 100) * 100 + 90;
      insertHistory.run(id, null, changed ? oldPrice : price, 'Cadastro do produto', admin.id, created);
      if (changed) insertHistory.run(id, oldPrice, price, pick(['Reajuste de coleção', 'Nova tabela de fornecedor', 'Ajuste de margem']), admin.id, priceUpdated);
      if (stock > 0) insertMove.run(id, stock, stock, admin.id, created);
      insertImage.run(id, cloneImage(pool.get(`${t.shape}:${colorName}`)!));
    }
  })();

  console.log(`Pronto: ${TOTAL} produtos criados.`);
}

main().then(() => db.close());
