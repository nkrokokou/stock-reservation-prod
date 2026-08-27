import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProductCard } from '../src/components/ProductCard';
import type { Product } from '../src/types';

const product: Product = { id: 1, name: 'Laptop Lenovo', quantity: 5 };

describe('ProductCard', () => {
  it('affiche le nom et le stock du produit', () => {
    render(
      <ProductCard
        product={product}
        onReserve={vi.fn()}
        onRelease={vi.fn()}
      />,
    );
    expect(screen.getByText('Laptop Lenovo')).toBeInTheDocument();
    expect(screen.getByText('5 unités')).toBeInTheDocument();
  });

  it('désactive la réservation quand le stock est nul', () => {
    render(
      <ProductCard
        product={{ ...product, quantity: 0 }}
        onReserve={vi.fn()}
        onRelease={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: 'Réserver' })).toBeDisabled();
  });

  it('appelle onReserve avec la quantité saisie', async () => {
    const onReserve = vi.fn().mockResolvedValue(undefined);

    render(
      <ProductCard
        product={product}
        onReserve={onReserve}
        onRelease={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('Quantité :');
    fireEvent.change(input, { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Réserver' }));

    expect(onReserve).toHaveBeenCalledWith(1, 3);
  });
});
