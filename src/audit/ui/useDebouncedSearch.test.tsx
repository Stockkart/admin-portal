// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation, useSearchParams } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedSearch } from './useDebouncedSearch';

function Harness() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const search = useDebouncedSearch(params.get('q') ?? '', (q) =>
    setParams(q ? { q } : {}, { replace: true }),
  );
  return (
    <>
      <input
        aria-label="q"
        value={search.value}
        onChange={(e) => search.onChange(e.target.value)}
      />
      <output data-testid="url">{location.search}</output>
      <button onClick={() => setParams({ q: 'external' })}>ext</button>
    </>
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('useDebouncedSearch', () => {
  it('typesWithSpacesAndPushesOnceAfterDebounce', () => {
    vi.useFakeTimers();
    render(
      <MemoryRouter>
        <Harness />
      </MemoryRouter>,
    );
    const input = screen.getByLabelText('q') as HTMLInputElement;
    for (const value of ['k', 'ku', 'kuber', 'kuber ', 'kuber p', 'kuber pharma']) {
      fireEvent.change(input, { target: { value } });
      act(() => {
        vi.advanceTimersByTime(100);
      });
    }
    expect(screen.getByTestId('url').textContent).toBe('');
    expect(input.value).toBe('kuber pharma');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('url').textContent).toBe('?q=kuber+pharma');
    expect(input.value).toBe('kuber pharma');
  });

  it('followsExternalUrlChange', () => {
    render(
      <MemoryRouter>
        <Harness />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('ext'));
    expect((screen.getByLabelText('q') as HTMLInputElement).value).toBe('external');
  });
});
