import type {
  ApiResponse,
  ClientOutcome,
  ConcurrencyResult,
  Product,
} from './types';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3001/products';

interface HttpError extends Error {
  status?: number;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    const err = new Error(data.error ?? 'Une erreur est survenue.') as HttpError;
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function fetchProducts(): Promise<Product[]> {
  const res = await fetch(API_BASE_URL);
  return handleResponse<Product[]>(res);
}

export async function reserveProduct(
  id: number,
  quantity: number,
): Promise<ApiResponse> {
  const res = await fetch(`${API_BASE_URL}/${id}/reserve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  });
  return handleResponse<ApiResponse>(res);
}

export async function releaseProduct(
  id: number,
  quantity: number,
): Promise<ApiResponse> {
  const res = await fetch(`${API_BASE_URL}/${id}/release`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  });
  return handleResponse<ApiResponse>(res);
}

export async function resetProducts(): Promise<ApiResponse> {
  const res = await fetch(`${API_BASE_URL}/reset`, { method: 'POST' });
  return handleResponse<ApiResponse>(res);
}

/**
 * Envoie deux réservations strictement parallèles sur le même produit,
 * pour démontrer le problème Senior de concurrence (une seule doit réussir).
 */
export async function simulateConcurrency(
  id: number,
  quantity = 1,
): Promise<ConcurrencyResult> {
  const fire = async (): Promise<ClientOutcome> => {
    const res = await fetch(`${API_BASE_URL}/${id}/reserve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity }),
    });
    const data = await res.json();
    return {
      success: res.ok,
      status: res.status,
      message: res.ok ? data.message : data.error,
    };
  };

  const [clientA, clientB] = await Promise.all([fire(), fire()]);
  return { clientA, clientB };
}
