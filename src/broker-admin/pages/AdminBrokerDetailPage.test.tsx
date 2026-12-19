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
  resetLink: vi.fn(),
  rules: vi.fn(),
  setPoolRule: vi.fn(),
  setCommissionRule: vi.fn(),
  setSellRights: vi.fn(),
  list: vi.fn(),
  ledger: vi.fn(),
}));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
vi.mock('../../plan-admin/queries/admin.hooks', () => ({
  useAdminPlansQuery: () => ({
    data: [
      { code: 'PRO', planName: 'Pro' },
      { code: 'BASIC', planName: 'Basic' },
    ],
  }),
}));

const rules = (over = {}) => ({
  brokerId: 'b1',
  poolRule: { marginPct: 10, paymentBonusPct: 5, trainingBonusPct: 5 },
  commissionRule: { marginCut: 20, paymentCut: 10, trainingCut: 10 },
  sellRights: [{ planCode: 'PRO', maxDiscountPercent: 15 }],
  effectiveSellRights: [],
  updatedAt: null,
  ...over,
});

beforeEach(() => {
  api.ruleChanges.mockResolvedValue([]);
  api.rules.mockResolvedValue(rules());
  api.list.mockResolvedValue([]);
  api.ledger.mockResolvedValue({ rows: [] });
});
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

  it('approves a broker before KYC is submitted', async () => {
    api.approve.mockResolvedValue(broker({ status: 'APPROVED' }));
    show(broker({ kyc: { ...broker().kyc!, submittedAt: null } }));
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(api.approve).toHaveBeenCalledWith('b1'));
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

  it('top-level brokers get the pool form, saved through the API', async () => {
    api.setPoolRule.mockResolvedValue(rules());
    show(broker({ status: 'APPROVED', parentBrokerId: null }));
    const margin = await screen.findByLabelText('Margin %');
    fireEvent.change(margin, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save pool rule' }));
    await waitFor(() =>
      expect(api.setPoolRule).toHaveBeenCalledWith('b1', {
        marginPct: 12,
        paymentBonusPct: 5,
        trainingBonusPct: 5,
      }),
    );
  });

  it('shows the API message when the server refuses a pool rule', async () => {
    api.setPoolRule.mockRejectedValue(new Error('Pool is below what children were given'));
    show(broker({ status: 'APPROVED', parentBrokerId: null }));
    await screen.findByLabelText('Margin %');
    fireEvent.click(screen.getByRole('button', { name: 'Save pool rule' }));
    expect(await screen.findByText('Pool is below what children were given')).toBeInTheDocument();
  });

  it('child brokers show their cuts and sell rights read-only: only the parent sets them', async () => {
    show(broker({ status: 'APPROVED', parentBrokerId: 'p1', level: 1 }));
    expect(await screen.findByText(/Only the parent broker can change these/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Margin cut %')).toBeNull();
    expect(screen.queryByLabelText('Margin %')).toBeNull();
    expect(screen.queryByLabelText('Pro maximum discount %')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save commission rule' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save sell rights' })).toBeNull();
    expect(screen.getByText('15%')).toBeInTheDocument();
  });

  it('lists catalogue plans in the sell rights editor and saves', async () => {
    api.setSellRights.mockResolvedValue(rules());
    show(broker({ status: 'APPROVED' }));
    expect(await screen.findByLabelText('Pro maximum discount %')).toHaveValue(15);
    fireEvent.click(screen.getByRole('button', { name: 'Save sell rights' }));
    await waitFor(() =>
      expect(api.setSellRights).toHaveBeenCalledWith('b1', [
        { planCode: 'PRO', maxDiscountPercent: 15 },
      ]),
    );
  });

  it('opens the rules forms when the broker has no rules record yet', async () => {
    api.rules.mockResolvedValue(
      rules({ poolRule: null, commissionRule: null, sellRights: null, effectiveSellRights: null }),
    );
    show(broker({ status: 'APPROVED' }));
    expect(await screen.findByText('No plans allowed yet.')).toBeInTheDocument();
    expect(screen.getByLabelText('Margin %')).toBeInTheDocument();
  });

  it('shows the broker ledger rows', async () => {
    api.ledger.mockResolvedValue({
      rows: [
        {
          id: 'r1',
          orderId: 'o9',
          kind: 'EARNING',
          part: 'MARGIN',
          amount: 250,
          state: 'HELD',
          note: null,
          createdAt: '2026-12-02T10:00:00Z',
        },
      ],
    });
    show(broker({ status: 'APPROVED' }));
    expect(await screen.findByText('₹250.00')).toBeInTheDocument();
    expect(api.ledger).toHaveBeenCalledWith({ brokerId: 'b1', orderId: undefined });
  });

  it('opens the move dialog for an approved broker', async () => {
    show(broker({ status: 'APPROVED' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Move broker' }));
    expect(await screen.findByText('Move Asha')).toBeInTheDocument();
  });

  it('detailCopyResetLinkShowsLinkAndWarning', async () => {
    api.resetLink.mockResolvedValue({
      link: 'https://x.in/reset?token=zzz',
      expiresAt: '2026-12-10T10:00:00Z',
    });
    show(broker({ status: 'APPROVED' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Copy reset link' }));
    await waitFor(() => expect(api.resetLink).toHaveBeenCalledWith('b1'));
    expect(await screen.findByLabelText('Link')).toHaveValue('https://x.in/reset?token=zzz');
    expect(
      screen.getByText(/Anyone with this link can set this broker's password/),
    ).toBeInTheDocument();
  });

  it('shows the invite link a resend returns', async () => {
    api.resendInvite.mockResolvedValue(
      broker({ status: 'INVITED', inviteLink: 'https://x.in/inv' }),
    );
    show(broker({ status: 'INVITED' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Resend invite' }));
    expect(await screen.findByLabelText('Link')).toHaveValue('https://x.in/inv');
  });

  it('hides a resend link on dismiss and shows no box without a link', async () => {
    api.resendInvite.mockResolvedValueOnce(broker({ status: 'INVITED' }));
    show(broker({ status: 'INVITED' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Resend invite' }));
    await waitFor(() => expect(api.resendInvite).toHaveBeenCalledTimes(1));
    expect(screen.queryByLabelText('Link')).toBeNull();
    api.resendInvite.mockResolvedValueOnce(broker({ inviteLink: 'https://x.in/inv' }));
    fireEvent.click(screen.getByRole('button', { name: 'Resend invite' }));
    expect(await screen.findByLabelText('Link')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Resend again' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hide link' }));
    await waitFor(() => expect(screen.queryByLabelText('Link')).toBeNull());
  });

  it('drops the link when another broker is opened', async () => {
    api.resetLink.mockResolvedValue({ link: 'https://x.in/r', expiresAt: '2026-12-10T10:00:00Z' });
    api.get.mockResolvedValue(broker({ status: 'APPROVED', parentBrokerId: 'b2' }));
    renderAdmin(<AdminBrokerDetailPage />, '/brokers/b1', '/brokers/:id');
    fireEvent.click(await screen.findByRole('button', { name: 'Copy reset link' }));
    expect(await screen.findByLabelText('Link')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Open parent' }));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('b2'));
    expect(screen.queryByLabelText('Link')).toBeNull();
  });

  it('offers the reset link only once a password exists', async () => {
    show(broker({ status: 'INVITED' }));
    await screen.findByRole('button', { name: 'Resend invite' });
    expect(screen.queryByRole('button', { name: 'Copy reset link' })).toBeNull();
    cleanup();
    show(broker({ status: 'APPROVED' }));
    expect(await screen.findByRole('button', { name: 'Copy reset link' })).toBeInTheDocument();
  });
});
