import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the storefront without an admin link', () => {
  render(<App />);
  expect(screen.getAllByText(/SRK Vibes/i).length).toBeGreaterThan(0);
  expect(screen.queryByRole('link', { name: /^admin$/i })).not.toBeInTheDocument();
});
