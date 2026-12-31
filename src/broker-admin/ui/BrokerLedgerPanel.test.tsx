// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LedgerRow } from '../model/types';
import { renderAdmin } from '../testing/renderAdmin';
import { BrokerLedgerPanel } from './BrokerLedgerPanel';

const api = vi.hoisted(() => ({ ledger: vi.fn() }));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));

const row = (over: Partial<LedgerRow>): LedgerRow => ({
  id: 'r1',
  orderId: 'o1',
  shopId: 's1',
  brokerId: 'b1',
  part: 'MARGIN',
  kind: 'EARNING',
  amount: 1234.5,
  refRowId: null,
  step: null,
  state: 'HELD',
  note: null,
  snapshot: null,
  createdAt: '2026-12-02T10:00:00Z',
  createdByType: 'SYSTEM',
  createdById: null,
  ...over,
});

afterEach(() => {
  cleanup();
  api.ledger.mockReset();
});

const show = () => renderAdmin(<BrokerLedgerPanel brokerId="b1" />, '/brokers/b1', '/brokers/:id');

describe('BrokerLedgerPanel', () => {
  it('lists the broker rows with amounts as the API returned them', async () => {
    api.ledger.mockResolvedValue({
      rows: [row({}), row({ id: 'r2', kind: 'PAYOUT', amount: 500 })],
    });
    show();
    expect(await screen.findByText('₹1,234.50')).toBeInTheDocument();
    expect(screen.getByText('₹500.00')).toBeInTheDocument();
    expect(api.ledger).toHaveBeenCalledWith({ brokerId: 'b1', orderId: undefined });
  });

  it('reads a voucher cut row as "Voucher commission"', async () => {
    api.ledger.mockResolvedValue({ rows: [row({ part: 'VOUCHER_CUT' })] });
    show();
    expect(await screen.findByText('Voucher commission')).toBeInTheDocument();
  });

  it('filters the rows by kind in the browser', async () => {
    api.ledger.mockResolvedValue({
      rows: [row({}), row({ id: 'r2', kind: 'PAYOUT', amount: 500 })],
    });
    show();
    await screen.findByText('₹1,234.50');
    fireEvent.click(screen.getByLabelText('Kind'));
    fireEvent.click(screen.getByRole('option', { name: 'PAYOUT' }));
    expect(screen.queryByText('₹1,234.50')).toBeNull();
    expect(screen.getByText('₹500.00')).toBeInTheDocument();
    expect(api.ledger).toHaveBeenCalledTimes(1);
  });

  it('opens the rows of one order from its link', async () => {
    api.ledger.mockResolvedValue({ rows: [row({})] });
    show();
    const cell = (await screen.findByText('o1')).closest('tr') as HTMLElement;
    fireEvent.click(within(cell).getByRole('link', { name: 'o1' }));
    await waitFor(() =>
      expect(api.ledger).toHaveBeenLastCalledWith({ brokerId: 'b1', orderId: 'o1' }),
    );
    expect(await screen.findByText('Rows of order o1')).toBeInTheDocument();
  });

  it('shows the API message when the ledger cannot load', async () => {
    api.ledger.mockRejectedValue(new Error('Ledger unavailable'));
    show();
    expect(await screen.findByText('Ledger unavailable')).toBeInTheDocument();
  });
});
