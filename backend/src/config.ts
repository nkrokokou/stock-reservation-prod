import path from 'node:path';

/**
 * Configuration centralisée du backend, alimentée par les variables
 * d'environnement. Fournit des valeurs par défaut sûres pour le
 * développement local (aucun secret codé en dur).
 */
export const config = {
  port: Number(process.env.PORT) || 3001,
  env: process.env.NODE_ENV || 'development',

  /**
   * Liste des origines autorisées par CORS. En production, on restreint
   * strictement (ex: l'URL du frontend déployé).
   */
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  /**
   * Chemin du fichier SQLite. En test, on utilise une base en mémoire
   * (chaque test part d'un état propre).
   */
  dbPath:
    process.env.DB_PATH ||
    (process.env.NODE_ENV === 'test' ? ':memory:' : path.resolve(__dirname, '../data/stock.db')),
} as const;
