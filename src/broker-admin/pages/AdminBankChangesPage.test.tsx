// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BrokerBankChangeResponse } from '../model/types';
import { renderAdmin } from '../testing/renderAdmin';
import { AdminBankChangesPage } from './AdminBankChangesPage';

const api = vi.hoisted(() => ({
  bankChanges: vi.fn(),
  approveBankChange: vi.fn(),
  rejectBankChange: vi.fn(),
}));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});

const change: BrokerBankChangeResponse = {
  id: 'c1',
  brokerId: 'b1',
  brokerName: 'Asha',
  holderName: 'Asha K',
  bankName: 'ICICI',
  accountMasked: '••••9999',
  ifsc: 'ICIC0000001',
  status: 'PENDING',
  rejectReason: null,
  requestedAt: '2026-12-01T10:00:00Z',
  decidedAt: null,
  currentHolderName: 'Asha K',
  currentBankName: 'HDFC',
  currentAccountMasked: '••••6621',
  currentIfsc: 'HDFC0000123',
};

describe('AdminBankChangesPage', () => {
  it('shows current and requested bank details side by side, masked', async () => {
    api.bankChanges.mockResolvedValue([change]);
    renderAdmin(<AdminBankChangesPage />);
    expect(await screen.findByText(/ICICI/)).toBeInTheDocument();
    expect(screen.getByText(/HDFC/)).toBeInTheDocument();
    expect(screen.getByText(/••••9999/)).toBeInTheDocument();
    expect(screen.getByText(/••••6621/)).toBeInTheDocument();
  });

  it('approves', async () => {
    api.bankChanges.mockResolvedValue([change]);
    api.approveBankChange.mockResolvedValue(change);
    renderAdmin(<AdminBankChangesPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(api.approveBankChange).toHaveBeenCalledWith('c1'));
  });

  it('rejects with a reason', async () => {
    api.bankChanges.mockResolvedValue([change]);
    api.rejectBankChange.mockResolvedValue(change);
    renderAdmin(<AdminBankChangesPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Mismatch' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reject change' }));
    await waitFor(() => expect(api.rejectBankChange).toHaveBeenCalledWith('c1', 'Mismatch'));
  });
});
