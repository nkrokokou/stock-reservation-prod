import React from 'react';
import type { Alert } from '../hooks/useProducts';

interface AlertBannerProps {
  alert: Alert;
  onClose: () => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ alert, onClose }) => {
  if (!alert) return null;

  return (
    <div className={`alert alert-${alert.type}`} role="alert">
      <span>{alert.message}</span>
      <button className="alert-close" onClick={onClose} aria-label="Fermer">
        ×
      </button>
    </div>
  );
};
