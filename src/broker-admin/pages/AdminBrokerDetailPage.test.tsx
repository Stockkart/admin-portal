// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrokerResponse } from '../model/types';
import { broker } from '../testing/fixtures';
import { renderAdmin } from '../testing/renderAdmin';
import { AdminBrokerDetailPage } from './AdminBrokerDetailPage';

const api = vi.hoisted(() => ({
  get: vi.fn(),
  approve: vi.fn(),
  reject: vi.fn(),
  suspend: vi.fn(),
  reinstate: vi.fn(),
  setWithdrawalsBlocked: vi.fn(),
  revealKyc: vi.fn(),
  ruleChanges: vi.fn(),
  resendInvite: vi.fn(),
}));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));

beforeEach(() => api.ruleChanges.mockResolvedValue([]));
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});

const show = (b: BrokerResponse) => {
  api.get.mockResolvedValue(b);
  return renderAdmin(<AdminBrokerDetailPage />, '/brokers/b1', '/brokers/:id');
};

describe('AdminBrokerDetailPage', () => {
  it('shows only masked KYC values, with status and reason', async () => {
    show(broker({ status: 'SUSPENDED', statusReason: 'Fraud' }));
    expect(await screen.findByText('XXXX-XXXX-1234')).toBeInTheDocument();
    expect(screen.getByText('••••6621')).toBeInTheDocument();
    expect(screen.getByText('Suspended')).toBeInTheDocument();
    expect(screen.getByText('Fraud')).toBeInTheDocument();
  });

  it('keeps approve disabled until KYC is submitted', async () => {
    show(broker({ kyc: { ...broker().kyc!, submittedAt: null } }));
    expect(await screen.findByRole('button', { name: 'Approve' })).toBeDisabled();
  });

  it('approves a broker whose KYC is in', async () => {
    api.approve.mockResolvedValue(broker({ status: 'APPROVED' }));
    show(broker());
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(api.approve).toHaveBeenCalledWith('b1'));
  });

  it('needs a reason to reject, then sends it', async () => {
    api.reject.mockResolvedValue(broker({ status: 'REJECTED' }));
    show(broker());
    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }));
    const dialog = screen.getByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Reject broker' });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Bad KYC' } });
    fireEvent.click(confirm);
    await waitFor(() => expect(api.reject).toHaveBeenCalledWith('b1', 'Bad KYC'));
  });

  it('shows the API message when a decision is refused', async () => {
    api.suspend.mockRejectedValue(new Error('Broker has open withdrawals'));
    show(broker({ status: 'APPROVED' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Suspend' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'x' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Suspend broker' }));
    expect(await within(dialog).findByText('Broker has open withdrawals')).toBeInTheDocument();
  });

  it('blocks withdrawals with a reason', async () => {
    api.setWithdrawalsBlocked.mockResolvedValue(broker({ withdrawalsBlocked: true }));
    show(broker({ status: 'APPROVED' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Block withdrawals' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Audit' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Block withdrawals' }));
    await waitFor(() =>
      expect(api.setWithdrawalsBlocked).toHaveBeenCalledWith('b1', true, 'Audit'),
    );
  });

  it('reveals plain numbers only after the click and forgets them on close', async () => {
    api.revealKyc.mockResolvedValue({
      aadhaarNumber: '123412341234',
      bankAccountNumber: '5566778899006621',
    });
    show(broker({ status: 'APPROVED' }));
    await screen.findByText('XXXX-XXXX-1234');
    expect(document.body.textContent).not.toContain('123412341234');
    fireEvent.click(screen.getByRole('button', { name: 'Reveal full numbers' }));
    expect(await screen.findByText('123412341234')).toBeInTheDocument();
    expect(screen.getByText('5566778899006621')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(document.body.textContent).not.toContain('123412341234'));
    expect(document.body.textContent).not.toContain('5566778899006621');
  });

  it('lists rule history', async () => {
    api.ruleChanges.mockResolvedValue([
      {
        id: 'r1',
        actorType: 'ADMIN',
        actorId: 'a1',
        field: 'poolRule.marginPct',
        oldValueJson: '10',
        newValueJson: '12',
        at: '2026-12-02T10:00:00Z',
      },
    ]);
    show(broker({ status: 'APPROVED' }));
    expect(await screen.findByText('poolRule.marginPct')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });
});
