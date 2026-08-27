import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { config } from '../config';
import { AppError } from '../errors/appError';

/**
 * Gestion centralisée des erreurs. Ne fuit jamais de stack trace complète
 * vers le client en production.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    const message = err.issues.map((issue) => issue.message).join(', ');
    res.status(400).json({ error: message });
    return;
  }

  // Erreur inattendue : on logue côté serveur, on renvoie un message générique.
  console.error('[erreur interne]', err);
  const message =
    config.env === 'production'
      ? 'Une erreur interne est survenue sur le serveur.'
      : err instanceof Error
        ? err.message
        : 'Une erreur interne est survenue sur le serveur.';
  res.status(500).json({ error: message });
}
