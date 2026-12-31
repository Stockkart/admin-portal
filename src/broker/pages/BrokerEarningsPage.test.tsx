// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EarningRow } from '../model/types';
import { renderBroker } from '../testing/renderBroker';
import { BrokerEarningsPage } from './BrokerEarningsPage';

const earnings = vi.fn();
vi.mock('../api/broker.api', () => ({
  brokerApi: { earnings: (p: number, s: number) => earnings(p, s) },
  onBrokerUnauthorized: () => () => undefined,
}));
afterEach(() => {
  cleanup();
  earnings.mockReset();
});

const rows = (n: number): EarningRow[] =>
  Array.from({ length: n }, (_, i) => ({
    rowId: `e${i}`,
    orderId: `o${i}`,
    shopId: 's1',
    part: 'MARGIN',
    amount: 100 + i,
    status: i === 0 ? 'HELD' : 'AVAILABLE',
    createdAt: '2026-12-01T10:00:00Z',
  }));

describe('BrokerEarningsPage', () => {
  it('shows each row with the status the API derived', async () => {
    earnings.mockResolvedValue(rows(2));
    renderBroker(<BrokerEarningsPage />);
    expect(await screen.findByText('HELD')).toBeInTheDocument();
    expect(screen.getByText('AVAILABLE')).toBeInTheDocument();
    expect(screen.getByText('₹101.00')).toBeInTheDocument();
    expect(earnings).toHaveBeenCalledWith(0, 20);
  });

  it('reads a voucher cut row as "Voucher commission"', async () => {
    earnings.mockResolvedValue(rows(1).map((r) => ({ ...r, part: 'VOUCHER_CUT' })));
    renderBroker(<BrokerEarningsPage />);
    expect(await screen.findByText('Voucher commission')).toBeInTheDocument();
  });

  it('pages forward while full pages come back', async () => {
    earnings.mockResolvedValueOnce(rows(20)).mockResolvedValue(rows(3));
    renderBroker(<BrokerEarningsPage />);
    await screen.findAllByText('MARGIN');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(earnings).toHaveBeenLastCalledWith(1, 20));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled());
  });
});
