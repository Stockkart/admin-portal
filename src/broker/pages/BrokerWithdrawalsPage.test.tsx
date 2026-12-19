// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrokerWithdrawalResponse } from '../model/types';
import { maskedKyc, me } from '../testing/fixtures';
import { renderBroker } from '../testing/renderBroker';
import { BrokerWithdrawalsPage } from './BrokerWithdrawalsPage';

const api = vi.hoisted(() => ({
  me: vi.fn(),
  balance: vi.fn(),
  withdrawals: vi.fn(),
  requestWithdrawal: vi.fn(),
}));
vi.mock('../api/broker.api', () => ({
  brokerApi: api,
  onBrokerUnauthorized: () => () => undefined,
}));

const balance = (available: number) => ({
  available,
  heldTraining: 0,
  heldReview: 0,
  reversedTotal: 0,
  withdrawalPending: 0,
  withdrawnTotal: 0,
  debt: 0,
});
const history: BrokerWithdrawalResponse = {
  id: 'w1',
  brokerId: 'me1',
  brokerName: 'Asha',
  amount: 1000,
  status: 'PAID',
  bankSnapshot: {
    holderName: 'Asha K',
    bankName: 'HDFC',
    accountMasked: '••••6621',
    ifsc: 'HDFC0000123',
  },
  tdsPercent: 5,
  tdsAmount: 50,
  netPayable: 950,
  utr: 'UTR777',
  rejectReason: null,
  requestedAt: '2026-11-01T10:00:00Z',
  decidedAt: '2026-11-02T10:00:00Z',
};

beforeEach(() => {
  localStorage.setItem('stockkart.broker.token', 't');
  api.me.mockResolvedValue(me({ kyc: maskedKyc }));
  api.withdrawals.mockResolvedValue([history]);
  api.balance.mockResolvedValue(balance(1500));
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  Object.values(api).forEach((f) => f.mockReset());
});

describe('BrokerWithdrawalsPage', () => {
  it('shows the balance and history with UTR and net payable from the API', async () => {
    renderBroker(<BrokerWithdrawalsPage />);
    expect(await screen.findByText('UTR777')).toBeInTheDocument();
    expect(screen.getByText('₹950.00')).toBeInTheDocument();
    expect(screen.getByText('₹1,500.00')).toBeInTheDocument();
  });

  it('applies to withdraw when there is a balance', async () => {
    api.requestWithdrawal.mockResolvedValue({ ...history, status: 'OPEN', utr: null });
    renderBroker(<BrokerWithdrawalsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Apply to withdraw' }));
    await waitFor(() => expect(api.requestWithdrawal).toHaveBeenCalledOnce());
  });

  it('shows the API reason when the request is refused', async () => {
    api.requestWithdrawal.mockRejectedValue(new Error('Minimum withdrawal is Rs 500'));
    renderBroker(<BrokerWithdrawalsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Apply to withdraw' }));
    expect(await screen.findByText('Minimum withdrawal is Rs 500')).toBeInTheDocument();
  });

  it('is disabled with a reason when there is nothing to withdraw', async () => {
    api.balance.mockResolvedValue(balance(0));
    renderBroker(<BrokerWithdrawalsPage />);
    expect(await screen.findByRole('button', { name: 'Apply to withdraw' })).toBeDisabled();
    expect(screen.getByText('Nothing available to withdraw yet.')).toBeInTheDocument();
  });

  it('asks for KYC first and links to the profile when KYC is not submitted', async () => {
    api.me.mockResolvedValue(me());
    renderBroker(<BrokerWithdrawalsPage />);
    expect(await screen.findByRole('button', { name: 'Apply to withdraw' })).toBeDisabled();
    expect(screen.getByText(/Complete your KYC before withdrawing/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Submit KYC' })).toHaveAttribute(
      'href',
      '/broker/profile',
    );
  });

  it('is disabled when withdrawals are blocked on the account', async () => {
    api.me.mockResolvedValue(me({ withdrawalsBlocked: true, kyc: maskedKyc }));
    renderBroker(<BrokerWithdrawalsPage />);
    expect(await screen.findByRole('button', { name: 'Apply to withdraw' })).toBeDisabled();
    expect(screen.getByText(/blocked on your account/i)).toBeInTheDocument();
  });

  it('is disabled while a request is already open', async () => {
    api.withdrawals.mockResolvedValue([{ ...history, status: 'OPEN', utr: null }]);
    renderBroker(<BrokerWithdrawalsPage />);
    expect(await screen.findByRole('button', { name: 'Apply to withdraw' })).toBeDisabled();
    expect(screen.getByText('You already have a request waiting.')).toBeInTheDocument();
  });
});
