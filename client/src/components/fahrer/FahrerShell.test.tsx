import { describe, test, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { Router } from 'wouter';
import { memoryLocation } from 'wouter/memory-location';
import { FahrerShell } from './FahrerShell';

afterEach(() => cleanup());

function renderAt(path: string) {
  const { hook } = memoryLocation({ path });
  return render(
    <Router hook={hook}>
      <FahrerShell><div data-testid="kind">test-content</div></FahrerShell>
    </Router>,
  );
}

describe('FahrerShell', () => {
  test('Übersicht (/fahrer): zeigt Branding + Refresh, KEIN Back', () => {
    renderAt('/fahrer');
    expect(screen.getByText('Calwer Fahrer')).toBeInTheDocument();
    expect(screen.getByLabelText(/Aktualisieren/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Zurück/i)).toBeNull();
  });

  test('Detail (/fahrer/lieferung/19): zeigt Back-Pfeil + "Touren", KEIN Refresh', () => {
    renderAt('/fahrer/lieferung/19');
    const back = screen.getByLabelText(/Zurück zu Touren/i);
    expect(back).toBeInTheDocument();
    expect(back.getAttribute('href')).toBe('/fahrer');
    expect(screen.getByText('Touren')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Aktualisieren/i)).toBeNull();
    // Branding-Text darf auf Detail-Page nicht doppelt erscheinen
    expect(screen.queryByText('Calwer Fahrer')).toBeNull();
  });

  test('rendert Children als Inhalt', () => {
    renderAt('/fahrer');
    expect(screen.getByTestId('kind')).toHaveTextContent('test-content');
  });

  test('keine Admin-Module sichtbar (Sicherheit)', () => {
    renderAt('/fahrer');
    expect(screen.queryByText(/QR-Codes/i)).toBeNull();
    expect(screen.queryByText(/Wallet/i)).toBeNull();
    expect(screen.queryByText(/Analytics/i)).toBeNull();
    expect(screen.queryByText(/Menü-Editor/i)).toBeNull();
  });
});
