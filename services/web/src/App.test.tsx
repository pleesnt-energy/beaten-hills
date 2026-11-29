import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import fixture from '../tests/fixtures/site-content.json';

describe('Beaten Hills routes', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
    window.localStorage.clear();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => fixture }));
  });

  afterEach(() => vi.restoreAllMocks());

  it('renders the approved home message and navigation', async () => {
    render(<App />);
    expect(await screen.findByText('Stay close to the signal.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Beaten Hills home/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Shows' })).not.toBeInTheDocument();
  });

  it('renders published releases from the content endpoint', async () => {
    window.history.pushState({}, '', '/music');
    render(<App />);
    expect(await screen.findByText('Illustrative release (not a real release)')).toBeInTheDocument();
  });

  it('renders the live dates section inside the broadcast page', async () => {
    window.history.pushState({}, '', '/broadcast');
    render(<App />);
    expect(await screen.findByText('Upcoming dates')).toBeInTheDocument();
  });

  it('renders published broadcast notes from the content endpoint', async () => {
    window.history.pushState({}, '', '/broadcast');
    render(<App />);
    expect(await screen.findByText('Illustrative broadcast note')).toBeInTheDocument();
  });

  it.each([
    ['/dispatches', 'January 18, 2026'],
    ['/signals', 'January 19, 2026'],
  ])('shows a human-friendly editorial date on %s', async (route, date) => {
    window.history.pushState({}, '', route);
    render(<App />);
    expect(await screen.findByText(date)).toBeInTheDocument();
  });
});