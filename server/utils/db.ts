import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

let dbInstance: DatabaseSync | null = null

function addDaysIso(days: number): string {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER NULL REFERENCES categories(id) ON DELETE RESTRICT,
      icon TEXT NOT NULL DEFAULT 'i-lucide-folder',
      color TEXT NOT NULL DEFAULT 'neutral',
      is_perishable_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON categories(parent_id);

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      quantity REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'unité(s)',
      min_quantity REAL NOT NULL DEFAULT 1,
      ideal_quantity REAL NULL,
      expiration_date TEXT NULL,
      expiry_alert_days INTEGER NOT NULL DEFAULT 7,
      location TEXT NULL,
      notes TEXT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_items_category_id ON items(category_id);
    CREATE INDEX IF NOT EXISTS idx_items_expiration_date ON items(expiration_date);
  `)
}

function seedInitialData(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM categories').get() as { count: number }
  if (row.count > 0) return

  const insertCat = db.prepare(`
    INSERT INTO categories (name, parent_id, icon, color, is_perishable_default)
    VALUES (?, ?, ?, ?, ?)
  `)

  const insertItem = db.prepare(`
    INSERT INTO items (name, category_id, quantity, unit, min_quantity, ideal_quantity, expiration_date, expiry_alert_days, location, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const tx = () => {
    // Root categories
    const alimId = Number(insertCat.run('Alimentation', null, 'i-lucide-utensils', 'emerald', 1).lastInsertRowid)
    const consoId = Number(insertCat.run('Consommables', null, 'i-lucide-sparkles', 'violet', 0).lastInsertRowid)
    const maisonId = Number(insertCat.run('Maison & Divers', null, 'i-lucide-box', 'orange', 0).lastInsertRowid)

    // Sub-categories under Alimentation
    const legumesId = Number(insertCat.run('Légumes', alimId, 'i-lucide-carrot', 'emerald', 1).lastInsertRowid)
    const fruitsId = Number(insertCat.run('Fruits', alimId, 'i-lucide-apple', 'rose', 1).lastInsertRowid)
    const laitiersId = Number(insertCat.run('Produits laitiers', alimId, 'i-lucide-milk', 'sky', 1).lastInsertRowid)
    const epicerieId = Number(insertCat.run('Épicerie sèche', alimId, 'i-lucide-wheat', 'amber', 1).lastInsertRowid)

    // Sub-categories under Consommables
    const hygieneId = Number(insertCat.run('Hygiène', consoId, 'i-lucide-droplets', 'sky', 0).lastInsertRowid)
    const entretienId = Number(insertCat.run('Entretien', consoId, 'i-lucide-spray-can', 'teal', 0).lastInsertRowid)

    // Sub-categories under Maison & Divers
    const pilesId = Number(insertCat.run('Piles & Éclairage', maisonId, 'i-lucide-battery-charging', 'amber', 0).lastInsertRowid)
    const sacsId = Number(insertCat.run('Papeterie & Emballage', maisonId, 'i-lucide-package', 'neutral', 0).lastInsertRowid)

    // Sample items
    insertItem.run('Haricots verts frais', legumesId, 1, 'kg', 1, 2, addDaysIso(2), 5, 'Frigo', 'À cuisiner rapidement')
    insertItem.run('Haricots verts (conserve)', legumesId, 4, 'boîte(s)', 2, 6, addDaysIso(240), 14, 'Placard cuisine', 'Extra-fins')
    insertItem.run('Tomates cerises', legumesId, 1, 'barquette(s)', 1, 2, addDaysIso(3), 5, 'Frigo', null)
    insertItem.run('Pommes Gala', fruitsId, 6, 'unité(s)', 4, 8, addDaysIso(10), 5, 'Corbeille à fruits', null)
    insertItem.run('Yaourts nature', laitiersId, 4, 'pot(s)', 4, 8, addDaysIso(-1), 5, 'Frigo', 'Vérifier le lot entamé')
    insertItem.run('Lait demi-écrémé', laitiersId, 2, 'L', 3, 6, addDaysIso(28), 7, 'Cellier', 'Pack de 6 x 1L')
    insertItem.run('Pâtes penne', epicerieId, 4, 'paquet(s)', 2, 5, addDaysIso(320), 14, 'Placard cuisine', null)
    insertItem.run('Riz basmati', epicerieId, 1.5, 'kg', 1, 2, addDaysIso(290), 14, 'Placard cuisine', null)

    insertItem.run('Papier toilette', hygieneId, 3, 'rouleau(x)', 6, 12, null, 7, 'Salle de bain', 'Paquet entamé')
    insertItem.run('Savon liquide mains', hygieneId, 2, 'flacon(s)', 1, 3, null, 7, 'Salle de bain', null)
    insertItem.run('Tablettes lave-vaisselle', entretienId, 0, 'boîte(s)', 1, 2, null, 7, 'Sous l\'évier', 'À racheter en priorité')
    insertItem.run('Éponges grattantes', entretienId, 5, 'unité(s)', 2, 6, null, 7, 'Sous l\'évier', null)

    insertItem.run('Piles AA (LR6)', pilesId, 4, 'unité(s)', 4, 8, null, 7, 'Tiroir entrée', null)
    insertItem.run('Sacs poubelle 50L', sacsId, 1, 'rouleau(x)', 2, 3, null, 7, 'Cellier', null)
  }

  db.exec('BEGIN')
  try {
    tx()
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance

  const dbPath = process.env.DATABASE_PATH || join(process.cwd(), 'data', 'stock.db')
  mkdirSync(dirname(dbPath), { recursive: true })

  const db = new DatabaseSync(dbPath)
  initSchema(db)
  seedInitialData(db)

  dbInstance = db
  return dbInstance
}
