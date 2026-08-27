import { Router, type Request, type Response } from 'express';
import { AppError } from '../errors/appError';
import type { StockService } from '../services/stockService';
import { quantitySchema } from '../validation/quantitySchema';

/**
 * Routes REST des produits.
 * Le service est injecté (dépendance), ce qui facilite les tests unitaires.
 */
export function createProductRouter(service: StockService): Router {
  const router = Router();

  // GET /products
  router.get('/', (_req: Request, res: Response) => {
    res.json(service.list());
  });

  // POST /products/:id/reserve
  router.post('/:id/reserve', (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    const qty = validateBody(req);

    const product = service.reserve(id, qty);
    res.json({
      message: 'Réservation effectuée avec succès.',
      product,
    });
  });

  // POST /products/:id/release
  router.post('/:id/release', (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    const qty = validateBody(req);

    const product = service.release(id, qty);
    res.json({
      message: 'Stock libéré avec succès.',
      product,
    });
  });

  return router;
}

function parseId(raw: string | undefined): number {
  if (raw === undefined) {
    throw new AppError(400, 'Identifiant de produit manquant.');
  }
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, 'Identifiant de produit invalide.');
  }
  return id;
}

function validateBody(req: Request): number {
  const parsed = quantitySchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join(', ');
    throw new AppError(400, message);
  }
  return parsed.data.quantity;
}