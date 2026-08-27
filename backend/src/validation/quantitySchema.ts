import { z } from 'zod';

/**
 * Schéma de validation du corps des requêtes reserve/release.
 * Rejette toute valeur non entière, nulle ou négative (HTTP 400).
 */
export const quantitySchema = z.object({
  quantity: z
    .number({ invalid_type_error: 'La quantité doit être un nombre.' })
    .int('La quantité doit être un nombre entier.')
    .positive('La quantité doit être strictement supérieure à 0.'),
});

export type QuantityInput = z.infer<typeof quantitySchema>;
