import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('framer-motion')>();
  return {
    ...actual,
    useReducedMotion: () => false,
    useScroll: () => ({ scrollYProgress: actual.motionValue(0) }),
    useTransform: (_sv: unknown, _i: unknown, output: unknown[]) =>
      actual.motionValue(output[0]),
  };
});

import Hero3D from './Hero3D';

describe('Hero3D — cinematic hero section', () => {
  test('rendert CALWER und KEBAPHAUS', () => {
    render(<Hero3D />);
    expect(screen.getAllByText('CALWER').length).toBeGreaterThan(0);
    expect(screen.getAllByText('KEBAPHAUS').length).toBeGreaterThan(0);
  });

  test('rendert Eyebrow und Standort-Pill', () => {
    render(<Hero3D />);
    expect(screen.getAllByText(/CALW · GERMANY · 1994/i).length).toBeGreaterThan(0);
  });

  test('Bestellen-CTA verlinkt auf #menu', () => {
    render(<Hero3D />);
    const links = screen.getAllByText('Jetzt bestellen');
    const ctaLink = links.map(el => el.closest('a')).find(a => a?.getAttribute('href') === '#menu');
    expect(ctaLink).toBeTruthy();
  });

  test('Telefon-Link ist korrekt', () => {
    render(<Hero3D />);
    const telLinks = screen.getAllByText(/07051 927587/).map(el => el.closest('a'));
    const validLink = telLinks.find(a => a?.getAttribute('href') === 'tel:07051927587');
    expect(validLink).toBeTruthy();
  });

  test('Standort-Info vorhanden', () => {
    render(<Hero3D />);
    expect(screen.getAllByText(/Inselgasse 3/i).length).toBeGreaterThan(0);
  });
});
