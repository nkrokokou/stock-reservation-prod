import React, { useState } from 'react';
import type { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onReserve: (id: number, quantity: number) => Promise<void>;
  onRelease: (id: number, quantity: number) => Promise<void>;
}

function stockBadge(qty: number): string {
  if (qty === 0) return 'badge badge-danger';
  if (qty <= 2) return 'badge badge-warning';
  return 'badge badge-success';
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onReserve,
  onRelease,
}) => {
  const [quantity, setQuantity] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setIsLoading(true);
    try {
      await action();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="product-card">
      <div className="product-header">
        <h3 className="product-name">{product.name}</h3>
        <span className="product-id">ID #{product.id}</span>
      </div>

      <div className="stock-info">
        <span className="stock-label">Stock disponible :</span>
        <span className={stockBadge(product.quantity)}>
          {product.quantity} unité{product.quantity > 1 ? 's' : ''}
        </span>
      </div>

      <div className="product-controls">
        <div className="input-group">
          <label htmlFor={`qty-${product.id}`}>Quantité :</label>
          <input
            id={`qty-${product.id}`}
            type="number"
            min={1}
            value={quantity}
            onChange={(e) =>
              setQuantity(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
            }
            disabled={isLoading}
          />
        </div>

        <div className="action-buttons">
          <button
            className="btn btn-primary"
            disabled={isLoading || product.quantity === 0}
            onClick={() => run(() => onReserve(product.id, quantity))}
          >
            {isLoading ? '...' : 'Réserver'}
          </button>
          <button
            className="btn btn-secondary"
            disabled={isLoading}
            onClick={() => run(() => onRelease(product.id, quantity))}
          >
            Libérer
          </button>
        </div>
      </div>
    </div>
  );
};
