import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestContext } from './helpers';

describe('GET /products', () => {
  it('renvoie le catalogue avec les stocks initiaux', async () => {
    const { app } = buildTestContext();
    const res = await request(app).get('/products');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(4);
    expect(res.body[0]).toMatchObject({ id: 1, name: 'Laptop Lenovo', quantity: 5 });
  });
});

describe('POST /products/:id/reserve', () => {
  it('réserve une quantité et décrémente le stock', async () => {
    const { app } = buildTestContext();
    const res = await request(app).post('/products/1/reserve').send({ quantity: 2 });

    expect(res.status).toBe(200);
    expect(res.body.product.quantity).toBe(3);
  });

  it('rejette une réservation supérieure au stock (409)', async () => {
    const { app } = buildTestContext();
    const res = await request(app).post('/products/1/reserve').send({ quantity: 99 });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Stock insuffisant');
  });

  it('rejette une quantité nulle ou négative (400)', async () => {
    const { app } = buildTestContext();

    const zero = await request(app).post('/products/1/reserve').send({ quantity: 0 });
    expect(zero.status).toBe(400);

    const negative = await request(app).post('/products/1/reserve').send({ quantity: -3 });
    expect(negative.status).toBe(400);
  });

  it('rejette une quantité non entière (400)', async () => {
    const { app } = buildTestContext();
    const res = await request(app).post('/products/1/reserve').send({ quantity: 1.5 });
    expect(res.status).toBe(400);
  });

  it('rejette un corps invalide / manquant (400)', async () => {
    const { app } = buildTestContext();
    const missing = await request(app).post('/products/1/reserve').send({});
    expect(missing.status).toBe(400);

    const string = await request(app).post('/products/1/reserve').send({ quantity: '2' });
    expect(string.status).toBe(400);
  });

  it('renvoie 404 pour un produit inexistant', async () => {
    const { app } = buildTestContext();
    const res = await request(app).post('/products/999/reserve').send({ quantity: 1 });
    expect(res.status).toBe(404);
  });
});

describe('POST /products/:id/release', () => {
  it('libère une quantité et incrémente le stock', async () => {
    const { app } = buildTestContext();
    const res = await request(app).post('/products/1/release').send({ quantity: 2 });

    expect(res.status).toBe(200);
    expect(res.body.product.quantity).toBe(7);
  });

  it('renvoie 404 pour un produit inexistant', async () => {
    const { app } = buildTestContext();
    const res = await request(app).post('/products/999/release').send({ quantity: 1 });
    expect(res.status).toBe(404);
  });

  it('rejette une quantité invalide (400)', async () => {
    const { app } = buildTestContext();
    const res = await request(app).post('/products/1/release').send({ quantity: -1 });
    expect(res.status).toBe(400);
  });
});

describe('routes inconnues', () => {
  it('renvoie 404', async () => {
    const { app } = buildTestContext();
    const res = await request(app).get('/inconnu');
    expect(res.status).toBe(404);
  });
});
