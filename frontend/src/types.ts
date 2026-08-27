export interface Product {
  id: number;
  name: string;
  quantity: number;
}

export interface ApiResponse {
  message?: string;
  error?: string;
  product?: Product;
}

export interface ConcurrencyResult {
  clientA: ClientOutcome;
  clientB: ClientOutcome;
}

export interface ClientOutcome {
  success: boolean;
  status: number;
  message: string;
}
