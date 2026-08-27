import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { config } from '../config';
import { seedProducts } from './seed';

export type StockDb = Database.Database;

let db: StockDb | null = null;

/**
 * Ouverture unique de la connexion SQLite.
 * Crée le répertoire parent si besoin (better-sqlite3 ne le fait pas).
 */
export function getDb(): StockDb {
  if (!db) {
    if (config.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
    }

    db = new Database(config.dbPath);
    db.pragma('journal_mode = WAL');

    // Le verrouillage est géré par des UPDATE atomiques et conditionnels.
    db.pragma('busy_timeout = 5000');

    createSchema(db);
  }
  return db;
}

function createSchema(connection: StockDb): void {
  connection.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      name     TEXT    NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity >= 0)
    );
  `);
}

/**
 * Réinitialise la base (DROP + recreate) et insère les données de départ.
 * Utilisé par le seed et par les tests pour repartir d'un état connu.
 */
export function resetDatabase(connection: StockDb = getDb()): void {
  connection.exec('DROP TABLE IF EXISTS products;');
  createSchema(connection);

  const insert = connection.prepare(
    'INSERT INTO products (name, quantity) VALUES (?, ?)',
  );

  const reset = connection.transaction(() => {
    for (const product of seedProducts) {
      insert.run(product.name, product.quantity);
    }
  });
  reset();
}

/** Ferme la connexion proprement (utilisé en test). */
export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}
