import { describe, test, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { SignatureShowcase } from './SignatureShowcase';

afterEach(() => cleanup());

// PA-0 Owner-Feedback #2/#3/#4: regression guard für zwei konkrete Owner-Befunde —
// (a) "Filmstreifen" ist kein Customer-Begriff und darf nirgends als sichtbarer Text
//     auftauchen; (b) der Showcase muss exakt einmal pro Render existieren, nicht
//     abhängig von Kategorie-/Produktgrid-Zustand (siehe HorizontalShowcase.tsx, dort
//     nicht mehr verwendet — GSAP-Pin-Root-Cause für mehrfaches Erscheinen).
describe('SignatureShowcase', () => {
  test('zeigt "Filmstreifen" nirgends als Text', () => {
    render(<SignatureShowcase />);
    expect(screen.queryByText(/Filmstreifen/i)).toBeNull();
  });

  test('rendert die Sektion genau einmal pro Aufruf', () => {
    render(<SignatureShowcase />);
    const sections = screen.getAllByLabelText('Unsere Signature Gerichte');
    expect(sections).toHaveLength(1);
  });

  test('zeigt jedes der drei Signature-Gerichte genau einmal', () => {
    render(<SignatureShowcase />);
    expect(screen.getAllByText('DÖNER')).toHaveLength(1);
    expect(screen.getAllByText('PIZZA')).toHaveLength(1);
    expect(screen.getAllByText('LAHMACUN')).toHaveLength(1);
  });

  test('ist strukturell unabhängig von Produktkategorie/-anzahl — zwei unabhängige Renders bleiben je bei einer Instanz', () => {
    const { unmount } = render(<SignatureShowcase />);
    expect(screen.getAllByLabelText('Unsere Signature Gerichte')).toHaveLength(1);
    unmount();
    render(<SignatureShowcase />);
    expect(screen.getAllByLabelText('Unsere Signature Gerichte')).toHaveLength(1);
  });
});
