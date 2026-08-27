import React, { useState } from 'react';
import { simulateConcurrency } from '../api';
import type { ConcurrencyResult, Product } from '../types';

interface ConcurrencyPanelProps {
  products: Product[];
  onRefresh: () => void;
}

export const ConcurrencyPanel: React.FC<ConcurrencyPanelProps> = ({
  products,
  onRefresh,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<ConcurrencyResult | null>(null);

  // Priorité au produit avec un stock faible ; sinon le premier de la liste.
  const target = products.find((p) => p.quantity === 1) ?? products[0];

  const run = async () => {
    if (!target) return;
    setIsRunning(true);
    setResult(null);
    try {
      const res = await simulateConcurrency(target.id, 1);
      setResult(res);
      onRefresh();
    } finally {
      setIsRunning(false);
    }
  };

  const oneSuccess =
    result &&
    result.clientA.success !== result.clientB.success;

  return (
    <div className="concurrency-panel">
      <div className="concurrency-header">
        <span className="concurrency-badge">Test Senior - Concurrence</span>
        <h2>Réservation simultanée (race condition)</h2>
        <p>
          Envoie deux réservations strictement parallèles de 1 unité sur{' '}
          <strong>{target?.name}</strong> (stock actuel : {target?.quantity}).
        </p>
      </div>

      <button
        className="btn btn-accent"
        onClick={run}
        disabled={isRunning || !target}
      >
        {isRunning ? 'Exécution...' : 'Simuler 2 réservations simultanées'}
      </button>

      {result && (
        <div className="concurrency-results">
          {([result.clientA, result.clientB] as const).map((client, index) => (
            <div
              key={index}
              className={`result-card ${client.success ? 'success' : 'failure'}`}
            >
              <div className="client-name">Client {index === 0 ? 'A' : 'B'}</div>
              <div>HTTP {client.status}</div>
              <div className="result-message">{client.message}</div>
            </div>
          ))}
          <div className="concurrency-conclusion">
            {oneSuccess ? (
              <p className="success-text">
                Exactement une réservation a réussi, sans stock négatif.
              </p>
            ) : (
              <p className="danger-text">
                Résultat inattendu : vérifiez le stock disponible avant le test.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
