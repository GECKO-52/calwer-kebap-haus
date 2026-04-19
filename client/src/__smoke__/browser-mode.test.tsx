import { render, screen } from '@testing-library/react';
import { test, expect } from 'vitest';

test('browser mode läuft — trivialer Render', () => {
  render(<div>Hello Calwer</div>);
  expect(screen.getByText('Hello Calwer')).toBeInTheDocument();
});
