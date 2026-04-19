import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Router } from 'wouter';
import type { ReactElement } from 'react';
import { StatCard } from './StatCard';

function renderWithRouter(ui: ReactElement) {
  return render(<Router>{ui}</Router>);
}

describe('StatCard — Stripe-pattern dashboard tile', () => {
  test('rendert Label und Value', () => {
    renderWithRouter(<StatCard label="Umsatz heute" value="50,00 €" />);
    expect(screen.getByText('Umsatz heute')).toBeInTheDocument();
    expect(screen.getByText('50,00 €')).toBeInTheDocument();
  });

  test('Hint optional — sichtbar mit hint, fehlt ohne hint', () => {
    const { rerender } = renderWithRouter(
      <StatCard label="L" value="1" hint="3 Bestellungen" />
    );
    expect(screen.getByText('3 Bestellungen')).toBeInTheDocument();

    rerender(
      <Router>
        <StatCard label="L" value="1" />
      </Router>
    );
    expect(screen.queryByText('3 Bestellungen')).toBeNull();
  });

  test('Trend-Badge up rendert +12.5% mit ChevronUp-Icon', () => {
    renderWithRouter(
      <StatCard
        label="x"
        value="1"
        trend={{ value: 12.5, label: 'vs. letzte Woche', direction: 'up' }}
      />
    );
    expect(screen.getByText('+12.5%')).toBeInTheDocument();
    // a11y-Anker auf dem Icon statt data-testid — SOTA
    expect(screen.getByLabelText('Trend aufwärts')).toBeInTheDocument();
  });

  test('Trend-Badge down rendert −4.2% mit Unicode-Minus U+2212, nicht ASCII-Hyphen', () => {
    renderWithRouter(
      <StatCard
        label="x"
        value="1"
        trend={{ value: 4.2, label: 'vs. gestern', direction: 'down' }}
      />
    );
    // Strict: das Zeichen muss U+2212 sein, nicht '-'
    expect(screen.getByText('\u22124.2%')).toBeInTheDocument();
    expect(screen.queryByText('-4.2%')).toBeNull(); // ASCII-Version darf NICHT da sein
    expect(screen.getByLabelText('Trend abwärts')).toBeInTheDocument();
  });

  test('Placeholder-Modus: Value wird Em-Dash "—", Root hat opacity-60', () => {
    const { container } = renderWithRouter(
      <StatCard label="Wallet-Verbindlichkeit" value="0 €" placeholder />
    );
    expect(screen.getByText('—')).toBeInTheDocument();
    // Der Original-Value darf nicht mehr da sein
    expect(screen.queryByText('0 €')).toBeNull();
    // Irgendein Element im DOM muss opacity-60 haben (der Card-Root)
    const dimmed = container.querySelector('.opacity-60');
    expect(dimmed).not.toBeNull();
  });

  test('href rendert als wouter-Link mit korrektem href-Attribut', () => {
    renderWithRouter(<StatCard label="x" value="1" href="/admin/orders" />);
    const link = screen.getByRole('link');
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/admin/orders');
  });
});
