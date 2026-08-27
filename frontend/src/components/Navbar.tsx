import React from 'react';

interface NavbarProps {
  onReset: () => void;
  isResetting: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onReset, isResetting }) => (
  <header className="navbar">
    <div className="navbar-brand">
      <span className="navbar-logo">📦</span>
      <h1>Réservation de Stock</h1>
    </div>
    <button className="btn btn-outline" onClick={onReset} disabled={isResetting}>
      {isResetting ? 'Réinitialisation...' : 'Réinitialiser'}
    </button>
  </header>
);
