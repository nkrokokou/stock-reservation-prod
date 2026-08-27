import { useCallback, useEffect, useState } from 'react';
import { fetchProducts, reserveProduct, releaseProduct } from '../api';
import type { ApiResponse, Product } from '../types';

export type Alert = { message: string; type: 'success' | 'error' } | null;

/**
 * Hook gérant le chargement des produits et les actions de réservation /
 * libération, avec un état de notification centralisé.
 */
export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [alert, setAlert] = useState<Alert>(null);

  const loadProducts = useCallback(async () => {
    try {
      const data = await fetchProducts();
      setProducts(data);
    } catch (err) {
      setAlert({
        type: 'error',
        message: err instanceof Error ? err.message : 'Impossible de charger les produits.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const showSuccess = (message: string) => setAlert({ type: 'success', message });
  const showError = (message: string) => setAlert({ type: 'error', message });
  const clearAlert = () => setAlert(null);

  const runAction = async (
    action: (id: number, quantity: number) => Promise<ApiResponse>,
    id: number,
    quantity: number,
    successMessage: string,
  ) => {
    try {
      await action(id, quantity);
      showSuccess(successMessage);
      await loadProducts();
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    }
  };

  const handleReserve = (id: number, quantity: number) =>
    runAction(reserveProduct, id, quantity, 'Réservation effectuée avec succès.');

  const handleRelease = (id: number, quantity: number) =>
    runAction(releaseProduct, id, quantity, 'Stock libéré avec succès.');

  return {
    products,
    isLoading,
    alert,
    showSuccess,
    showError,
    clearAlert,
    handleReserve,
    handleRelease,
    loadProducts,
  };
}
