import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { describe, it, expect } from 'vitest';
import App from './App';

describe('Public Website Experience', () => {
  it('renders without crashing and mounts the header brand', () => {
    render(<App />);
    const brands = screen.getAllByText(/FitnessTracker/i);
    expect(brands.length).toBeGreaterThanOrEqual(1);
    expect(brands[0]).toBeInTheDocument();
  });

  it('renders navigation links for all 5 public pages', () => {
    render(<App />);
    expect(screen.getAllByRole('link', { name: /^Home$/i })[0]).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /^About Us$/i })[0]).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /^Features$/i })[0]).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /^Pricing$/i })[0]).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /^Contact Us$/i })[0]).toBeInTheDocument();
  });
});
