import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { OrderStatusBadge } from './OrderStatusBadge';

describe('OrderStatusBadge', () => {
  test('rendert Label "Neu" bei status="pending"', () => {
    render(<OrderStatusBadge status="pending" />);
    expect(screen.getByText('Neu')).toBeInTheDocument();
  });

  test('rendert Label "Unterwegs" bei status="delivering" mit Truck-Icon', () => {
    const { container } = render(<OrderStatusBadge status="delivering" />);
    expect(screen.getByText('Unterwegs')).toBeInTheDocument();

    // lucide-react renders SVGs with `lucide-truck` class — a stable hook
    // that doesn't depend on icon innerHTML or lucide-internal DOM details.
    const truck = container.querySelector('svg.lucide-truck');
    expect(truck).not.toBeNull();
  });

  test('forwards className-Prop an Badge-Root', () => {
    const { container } = render(
      <OrderStatusBadge status="delivered" className="test-marker-xyz" />
    );
    const marker = container.querySelector('.test-marker-xyz');
    expect(marker).not.toBeNull();
  });
});
