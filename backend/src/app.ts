import cors from 'cors';
import express, { type Express } from 'express';
import { config } from './config';
import { resetDatabase } from './db/connection';
import { errorHandler } from './middleware/errorHandler';
import { createProductRouter } from './routes/products';
import { StockService } from './services/stockService';
import { ProductRepository } from './repositories/productRepository';
import type { StockDb } from './db/connection';

/**
 * Construit l'application Express sans la démarrer (permet de tester via
 * supertest sans ouvrir de port). Le repository est construit à partir de
 * la connexion SQLite injectée.
 */
export function createApp(db: StockDb): Express {
  const app = express();

  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json());

  const repository = new ProductRepository(db);
  const service = new StockService(repository);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Utilitaire de démo : re-seed de la base (relance le scénario senior).
  app.post('/products/reset', (_req, res) => {
    resetDatabase(db);
    res.json({ message: 'Stocks réinitialisés.', products: service.list() });
  });

  app.use('/products', createProductRouter(service));

  // 404 pour les routes inconnues
  app.use((_req, res) => {
    res.status(404).json({ error: 'Route introuvable.' });
  });

  app.use(errorHandler);

  return app;
}

