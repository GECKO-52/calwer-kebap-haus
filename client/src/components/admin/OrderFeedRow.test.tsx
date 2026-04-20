import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Router } from 'wouter';
import type { ReactElement } from 'react';
import { OrderFeedRow } from './OrderFeedRow';
import type { RecentOrder } from '@/hooks/useRecentOrders';

function renderInRouter(ui: ReactElement) {
  return render(<Router>{ui}</Router>);
}

const NOW = new Date('2026-04-20T15:00:00Z');

function mockOrder(overrides: Partial<RecentOrder> = {}): RecentOrder {
  return {
    id: 42,
    orderNumber: 'ORD-TEST-1',
    customerName: 'Test Kunde',
    status: 'pending',
    total: 1450,
    createdAt: new Date(NOW.getTime() - 3 * 60 * 1000).toISOString(),
    ...overrides,
  };
}

describe('OrderFeedRow', () => {
  test('rendert Kundenname, Order-Number, Total in Euro, Status-Badge', () => {
    const { container } = renderInRouter(<OrderFeedRow order={mockOrder()} now={NOW} />);
    expect(screen.getByText('Test Kunde')).toBeInTheDocument();
    expect(screen.getByText('#ORD-TEST-1')).toBeInTheDocument();
    // Testing-Library normalisiert NBSP→Leerzeichen, also Regex-Match auf
    // Ziffern + Euro-Symbol unabhängig von Whitespace-Art.
    expect(container.textContent).toMatch(/14,50\s*€/);
    // Status-Badge für pending → "Neu"
    expect(screen.getByText('Neu')).toBeInTheDocument();
  });

  test('zeigt relative Zeit "vor 3 Min."-artig mit injected now', () => {
    const order = mockOrder({
      createdAt: new Date(NOW.getTime() - 3 * 60 * 1000).toISOString(),
    });
    const { container } = renderInRouter(<OrderFeedRow order={order} now={NOW} />);
    const text = container.textContent ?? '';
    expect(text).toMatch(/3\s*Min/);
    expect(text).toContain('vor');
  });

  test('Link-Href enthält highlight-Query-Param mit Order-ID', () => {
    const { container } = renderInRouter(<OrderFeedRow order={mockOrder({ id: 123 })} now={NOW} />);
    // Wouter v3 kann mehrere Anker rendern (Router-Portal-Detail). Wir
    // selektieren den einen Anker, der auf unsere Ziel-Route zeigt —
    // semantisch das, was uns interessiert.
    const link = container.querySelector('a[href*="/admin/orders"]');
    expect(link).not.toBeNull();
    expect(link?.getAttribute('href')).toContain('highlight=123');
  });
});
