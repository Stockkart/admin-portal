// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditShopRow } from '@inventory-platform/audit/types';
import { ShopPicker } from './ShopPicker';

const queryMock = vi.fn();
vi.mock('@inventory-platform/api-client', () => ({ isApiError: () => false }));
vi.mock('../queries/hooks', () => ({
  useAuditShopsQuery: (filters: unknown, options: unknown) => queryMock(filters, options),
}));

function shop(over: Partial<AuditShopRow> = {}): AuditShopRow {
  return {
    shopId: 's1',
    shopName: 'Kuber Pharma',
    shopState: 'GJ',
    shopPhone: '9800000001',
    ...over,
  } as AuditShopRow;
}

function result(entries: AuditShopRow[], over: Record<string, unknown> = {}) {
  return { data: { entries }, isFetching: false, isError: false, error: null, ...over };
}

beforeEach(() => {
  vi.useFakeTimers();
  queryMock.mockReset();
  queryMock.mockReturnValue(result([shop(), shop({ shopId: 's2', shopName: 'Kuber Stores' })]));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function type(value: string) {
  fireEvent.change(screen.getByRole('combobox', { name: 'Find a shop' }), { target: { value } });
  act(() => {
    vi.advanceTimersByTime(400);
  });
}

describe('ShopPicker', () => {
  it('does not query until something is typed, then queries with the text, inactive shops and a small page', () => {
    render(<ShopPicker onSelect={vi.fn()} />);
    expect(queryMock).toHaveBeenLastCalledWith(expect.objectContaining({ q: '' }), {
      enabled: false,
    });
    type('kub');
    expect(queryMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: 'kub', includeInactive: true, size: 8, page: 0 }),
      { enabled: true },
    );
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(screen.getAllByText('GJ · 9800000001')).toHaveLength(2);
  });

  it('selects a shop on click and closes the list', () => {
    const onSelect = vi.fn();
    render(<ShopPicker onSelect={onSelect} />);
    type('kub');
    fireEvent.click(screen.getByRole('option', { name: /Kuber Stores/ }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ shopId: 's2' }));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect((screen.getByRole('combobox') as HTMLInputElement).value).toBe('');
  });

  it('selects with the arrow keys and Enter', () => {
    const onSelect = vi.fn();
    render(<ShopPicker onSelect={onSelect} />);
    type('kub');
    const input = screen.getByRole('combobox');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[1]?.id);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ shopId: 's2' }));
  });

  it('closes on Escape without selecting', () => {
    const onSelect = vi.fn();
    render(<ShopPicker onSelect={onSelect} />);
    type('kub');
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('combobox').getAttribute('aria-expanded')).toBe('false');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('says so when no shop matches', () => {
    queryMock.mockReturnValue(result([]));
    render(<ShopPicker onSelect={vi.fn()} />);
    type('zzz');
    expect(screen.getByText('No shops match.')).toBeTruthy();
  });

  it('shows a loading state and an error state', () => {
    queryMock.mockReturnValue({ data: undefined, isFetching: true, isError: false, error: null });
    const { unmount } = render(<ShopPicker onSelect={vi.fn()} />);
    type('kub');
    expect(screen.getByText('Searching shops…')).toBeTruthy();
    unmount();
    queryMock.mockReturnValue({
      data: undefined,
      isFetching: false,
      isError: true,
      error: new Error('boom'),
    });
    render(<ShopPicker onSelect={vi.fn()} />);
    type('kub');
    expect(screen.getByRole('alert').textContent).toContain('boom');
  });

  it('closes on blur', () => {
    render(<ShopPicker onSelect={vi.fn()} />);
    type('kub');
    fireEvent.blur(screen.getByRole('combobox'));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('reopens when typing again after Escape', () => {
    render(<ShopPicker onSelect={vi.fn()} />);
    type('kub');
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    type('kube');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('does not let Enter pick stale rows kept as placeholder data', () => {
    const onSelect = vi.fn();
    queryMock.mockReturnValue(result([shop()], { isPlaceholderData: true }));
    render(<ShopPicker onSelect={onSelect} />);
    type('kub');
    expect(screen.getByText('Searching shops…')).toBeTruthy();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('keeps the highlight valid when there are no rows and then rows arrive', () => {
    queryMock.mockReturnValue(result([]));
    const onSelect = vi.fn();
    const { rerender } = render(<ShopPicker onSelect={onSelect} />);
    type('zzz');
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' });
    queryMock.mockReturnValue(result([shop()]));
    rerender(<ShopPicker onSelect={onSelect} />);
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ shopId: 's1' }));
  });
});
