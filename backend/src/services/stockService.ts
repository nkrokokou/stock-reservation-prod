import { AppError } from '../errors/appError';
import { ProductRepository } from '../repositories/productRepository';
import type { Product } from '../types';

/**
 * Couche métier : applique les règles de gestion et traduit les erreurs
 * données en erreurs HTTP. Les accès au repository sont atomiques, donc
 * aucune logique de verrouillage supplémentaire n'est nécessaire ici.
 */
export class StockService {
  constructor(private readonly products: ProductRepository) {}

  list(): Product[] {
    return this.products.getAll();
  }

  /**
   * Réserve `qty` unités. Lève 404 si le produit n'existe pas, 409 si le
   * stock est insuffisant (décrémentation atomique impossible).
   */
  reserve(id: number, qty: number): Product {
    this.assertQuantity(qty);

    const updated = this.products.reserveAtomically(id, qty);
    if (!updated) {
      if (!this.products.getById(id)) {
        throw new AppError(404, `Produit avec l'identifiant ${id} introuvable.`);
      }
      throw new AppError(
        409,
        `Stock insuffisant pour le produit ${id} : réservation impossible.`,
      );
    }
    return updated;
  }

  /** Libère `qty` unités. Lève 404 si le produit n'existe pas. */
  release(id: number, qty: number): Product {
    this.assertQuantity(qty);

    const updated = this.products.releaseAtomically(id, qty);
    if (!updated) {
      throw new AppError(404, `Produit avec l'identifiant ${id} introuvable.`);
    }
    return updated;
  }

  private assertQuantity(qty: number): void {
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new AppError(
        400,
        'La quantité doit être un entier strictement positif.',
      );
    }
  }
}
