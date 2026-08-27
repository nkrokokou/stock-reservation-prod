import type { StockDb } from '../db/connection';
import type { Product } from '../types';

interface ProductRow {
  id: number;
  name: string;
  quantity: number;
}

function toProduct(row: ProductRow): Product {
  return { id: row.id, name: row.name, quantity: row.quantity };
}

/**
 * Couche d'accès aux données. Toutes les opérations de modification du stock
 * utilisent des UPDATE atomiques et conditionnels : c'est ici que vit la
 * garantie de concurrence, pas dans un verrou d'application.
 */
export class ProductRepository {
  constructor(private readonly db: StockDb) {}

  getAll(): Product[] {
    const rows = this.db
      .prepare('SELECT id, name, quantity FROM products ORDER BY id ASC')
      .all() as ProductRow[];
    return rows.map(toProduct);
  }

  getById(id: number): Product | undefined {
    const row = this.db
      .prepare('SELECT id, name, quantity FROM products WHERE id = ?')
      .get(id) as ProductRow | undefined;
    return row ? toProduct(row) : undefined;
  }

  /**
   * Réserve `qty` unités de façon ATOMIQUE. L'UPDATE conditionnel
   * (`quantity >= qty`) garantit qu'aucux stock négatif ne peut apparaître,
   * même avec deux requêtes strictement simultanées : le serveur SQLite
   * sérialise les écritures et une seule UPDATE verra `quantity >= qty`.
   *
   * @returns Le produit mis à jour, ou `null` si aucune ligne n'a été modifiée.
   */
  reserveAtomically(id: number, qty: number): Product | null {
    const result = this.db
      .prepare(
        'UPDATE products SET quantity = quantity - ? WHERE id = ? AND quantity >= ?',
      )
      .run(qty, id, qty);

    if (result.changes === 0) {
      return null;
    }
    return this.getById(id)!;
  }

  /**
   * Libère `qty` unités de façon atomique (ajout au stock).
   */
  releaseAtomically(id: number, qty: number): Product | null {
    const result = this.db
      .prepare('UPDATE products SET quantity = quantity + ? WHERE id = ?')
      .run(qty, id);

    if (result.changes === 0) {
      return null;
    }
    return this.getById(id)!;
  }
}
