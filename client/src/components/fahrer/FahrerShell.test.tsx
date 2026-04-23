import { describe, test, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Router } from 'wouter';
import { FahrerShell } from './FahrerShell';

afterEach(() => cleanup());

describe('FahrerShell', () => {
  test('rendet Fahrer-Branding statt Admin-Sidebar', () => {
    render(<Router><FahrerShell><div>kind</div></FahrerShell></Router>);
    expect(screen.getByText('Calwer Fahrer')).toBeInTheDocument();
    expect(screen.getByText('Touren')).toBeInTheDocument();
    // Bewusst NICHT vorhanden:
    expect(screen.queryByText(/QR-Codes/)).toBeNull();
    expect(screen.queryByText(/Wallet/)).toBeNull();
    expect(screen.queryByText(/Analytics/)).toBeNull();
    expect(screen.queryByText(/Menü-Editor/)).toBeNull();
  });

  test('zeigt Children als Inhalt', () => {
    render(<Router><FahrerShell><div data-testid="kind">test-content</div></FahrerShell></Router>);
    expect(screen.getByTestId('kind')).toHaveTextContent('test-content');
  });

  test('Touren-Link verweist auf /fahrer', () => {
    const { container } = render(
      <Router><FahrerShell><div /></FahrerShell></Router>,
    );
    const links = container.querySelectorAll('a[href="/fahrer"]');
    expect(links.length).toBeGreaterThanOrEqual(1);
  });
});
