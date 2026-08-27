import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestContext } from './helpers';

/**
 * Problème Senior obligatoire :
 * Il reste 1 article. Deux requêtes arrivent quasiment simultanément
 * (Client A et Client B réservent 1). Une seule réservation doit réussir.
 *
 * La garantie vient de la décrémentation atomique et conditionnelle en base
 * (`UPDATE ... SET quantity = quantity - ? WHERE id = ? AND quantity >= ?`),
 * exécutée par le moteur SQLite de façon sérialisée.
 */
describe('Problème Senior : concurrence sur 1 article restant', () => {
  it('exactement une réservation réussit quand deux clients réservent le dernier article', async () => {
    const { app } = buildTestContext();

    // Le produit #2 (MacBook Pro M3) a un stock initial de 1.
    const listBefore = await request(app).get('/products');
    const before = (listBefore.body as { id: number; quantity: number }[]).find(
      (p) => p.id === 2,
    );
    expect(before?.quantity).toBe(1);

    // Deux requêtes strictement parallèles.
    const [clientA, clientB] = await Promise.all([
      request(app).post('/products/2/reserve').send({ quantity: 1 }),
      request(app).post('/products/2/reserve').send({ quantity: 1 }),
    ]);

    const successCount = [clientA, clientB].filter((r) => r.status === 200).length;
    const conflictCount = [clientA, clientB].filter((r) => r.status === 409).length;

    // Une seule réservation acceptée, l'autre rejetée.
    expect(successCount).toBe(1);
    expect(conflictCount).toBe(1);

    // Le stock final est 0, jamais négatif.
    const listAfter = await request(app).get('/products');
    const after = (listAfter.body as { id: number; quantity: number }[]).find(
      (p) => p.id === 2,
    );
    expect(after?.quantity).toBe(0);
  });

  it('empêche le stock négatif sous forte charge (100 requêtes sur 10 articles)', async () => {
    const { app } = buildTestContext();

    const requests = Array.from({ length: 100 }, () =>
      request(app).post('/products/3/reserve').send({ quantity: 1 }),
    );

    const results = await Promise.all(requests);
    const successes = results.filter((r) => r.status === 200).length;

    // Produit #3 : stock initial 10, donc au plus 10 réservations réussissent.
    expect(successes).toBe(10);

    const listAfter = await request(app).get('/products');
    const after = (listAfter.body as { id: number; quantity: number }[]).find(
      (p) => p.id === 3,
    );
    expect(after?.quantity).toBe(0);
  });
});
