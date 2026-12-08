// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BrokerWithdrawalResponse } from '../model/types';
import { renderAdmin } from '../testing/renderAdmin';
import { AdminBrokerWithdrawalsPage } from './AdminBrokerWithdrawalsPage';

const api = vi.hoisted(() => ({
  withdrawals: vi.fn(),
  payWithdrawal: vi.fn(),
  rejectWithdrawal: vi.fn(),
}));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});

const w = (id: string, name: string): BrokerWithdrawalResponse => ({
  id,
  brokerId: `b-${id}`,
  brokerName: name,
  amount: 1000,
  status: 'OPEN',
  bankSnapshot: {
    holderName: 'Asha K',
    bankName: 'HDFC',
    accountMasked: '••••6621',
    ifsc: 'HDFC0000123',
  },
  tdsPercent: 5,
  tdsAmount: 50,
  netPayable: 950,
  utr: null,
  rejectReason: null,
  requestedAt: '2026-12-01T10:00:00Z',
  decidedAt: null,
});

describe('AdminBrokerWithdrawalsPage', () => {
  it('shows the open queue with masked bank details and the API net payable', async () => {
    api.withdrawals.mockResolvedValue([w('w1', 'Asha')]);
    renderAdmin(<AdminBrokerWithdrawalsPage />);
    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect(api.withdrawals).toHaveBeenCalledWith('OPEN');
    expect(screen.getByText(/••••6621/)).toBeInTheDocument();
    expect(screen.getByText('₹950.00')).toBeInTheDocument();
  });

  it('needs a UTR to pay, then sends utr and note', async () => {
    api.withdrawals.mockResolvedValue([w('w1', 'Asha')]);
    api.payWithdrawal.mockResolvedValue({});
    renderAdmin(<AdminBrokerWithdrawalsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Pay' }));
    const dialog = screen.getByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Mark as paid' });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText(/^UTR/), { target: { value: 'UTR123' } });
    fireEvent.change(within(dialog).getByLabelText(/^Note/), { target: { value: 'NEFT' } });
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(api.payWithdrawal).toHaveBeenCalledWith('w1', { utr: 'UTR123', note: 'NEFT' }),
    );
  });

  it('shows the already-decided message and keeps the dialog', async () => {
    api.withdrawals.mockResolvedValue([w('w1', 'Asha')]);
    api.payWithdrawal.mockRejectedValue(new Error('This request was already decided'));
    renderAdmin(<AdminBrokerWithdrawalsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Pay' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/^UTR/), { target: { value: 'UTR123' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mark as paid' }));
    expect(await within(dialog).findByText('This request was already decided')).toBeInTheDocument();
  });

  it('disables the buttons while a payment is in flight', async () => {
    api.withdrawals.mockResolvedValue([w('w1', 'Asha')]);
    api.payWithdrawal.mockReturnValue(new Promise(() => undefined));
    renderAdmin(<AdminBrokerWithdrawalsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Pay' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/^UTR/), { target: { value: 'UTR123' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mark as paid' }));
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled(),
    );
  });

  it('a rejected request leaves the open queue', async () => {
    api.withdrawals
      .mockResolvedValueOnce([w('w1', 'Asha'), w('w2', 'Ravi')])
      .mockResolvedValue([w('w2', 'Ravi')]);
    api.rejectWithdrawal.mockResolvedValue({});
    renderAdmin(<AdminBrokerWithdrawalsPage />);
    await screen.findByText('Asha');
    fireEvent.click(screen.getAllByRole('button', { name: 'Reject' })[0]);
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: 'Bank mismatch' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reject request' }));
    await waitFor(() => expect(api.rejectWithdrawal).toHaveBeenCalledWith('w1', 'Bank mismatch'));
    await waitFor(() => expect(screen.queryByText('Asha')).toBeNull());
    expect(screen.getByText('Ravi')).toBeInTheDocument();
  });
});
