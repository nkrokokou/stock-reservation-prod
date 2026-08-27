import { useState } from 'react';
import { Navbar } from './components/Navbar';
import { AlertBanner } from './components/AlertBanner';
import { ProductCard } from './components/ProductCard';
import { ConcurrencyPanel } from './components/ConcurrencyPanel';
import { useProducts } from './hooks/useProducts';
import { resetProducts } from './api';

export function App() {
  const {
    products,
    isLoading,
    alert,
    clearAlert,
    showSuccess,
    showError,
    handleReserve,
    handleRelease,
    loadProducts,
  } = useProducts();
  const [isResetting, setIsResetting] = useState(false);

  const handleReset = async () => {
    setIsResetting(true);
    try {
      await resetProducts();
      showSuccess('Les stocks ont été réinitialisés.');
      await loadProducts();
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Échec de la réinitialisation.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="app-container">
      <Navbar onReset={handleReset} isResetting={isResetting} />

      <main className="content-container">
        <AlertBanner alert={alert} onClose={clearAlert} />

        <section className="section-block">
          <div className="section-title-wrapper">
            <h2>Catalogue des produits</h2>
            <button
              className="btn btn-outline"
              onClick={loadProducts}
              disabled={isLoading}
            >
              Actualiser
            </button>
          </div>

          {isLoading ? (
            <div className="loading-state">Chargement du stock...</div>
          ) : (
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onReserve={handleReserve}
                  onRelease={handleRelease}
                />
              ))}
            </div>
          )}
        </section>

        <section className="section-block">
          <ConcurrencyPanel products={products} onRefresh={loadProducts} />
        </section>
      </main>

      <footer className="app-footer">
        <p>Réservation de Stock — TypeScript / Express / React</p>
      </footer>
    </div>
  );
}

export default App;
