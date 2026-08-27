export interface SeedProduct {
  name: string;
  quantity: number;
}

/**
 * Données initiales du catalogue. Le produit "MacBook Pro M3" possède un
 * stock de 1 unité, ce qui sert au démonstrateur du problème de concurrence.
 */
export const seedProducts: SeedProduct[] = [
  { name: 'Laptop Lenovo', quantity: 5 },
  { name: 'MacBook Pro M3', quantity: 1 },
  { name: 'Souris Logi MX Master', quantity: 10 },
  { name: 'Écran Dell 27 4K', quantity: 3 },
];
