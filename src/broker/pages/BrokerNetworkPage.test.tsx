// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrokerTreeNode } from '../model/types';
import { me } from '../testing/fixtures';
import { renderBroker } from '../testing/renderBroker';
import { BrokerNetworkPage } from './BrokerNetworkPage';

const api = vi.hoisted(() => ({
  me: vi.fn(),
  network: vi.fn(),
  invites: vi.fn(),
  invite: vi.fn(),
  resendInvite: vi.fn(),
  childRules: vi.fn(),
  myRules: vi.fn(),
  setChildCommission: vi.fn(),
  setChildSellRights: vi.fn(),
}));
vi.mock('../api/broker.api', () => ({
  brokerApi: api,
  onBrokerUnauthorized: () => () => undefined,
}));
beforeEach(() => {
  localStorage.setItem('stockkart.broker.token', 't');
  api.me.mockResolvedValue(me());
  api.invites.mockResolvedValue([]);
  api.myRules.mockResolvedValue({
    brokerId: 'me1',
    poolRule: null,
    commissionRule: null,
    sellRights: [],
    effectiveSellRights: [{ planCode: 'PRO', maxDiscountPercent: 20 }],
    updatedAt: null,
  });
  api.childRules.mockResolvedValue({
    brokerId: 'c1',
    poolRule: null,
    commissionRule: { marginCut: 20, paymentCut: 10, trainingCut: 10 },
    sellRights: [],
    effectiveSellRights: [],
    updatedAt: null,
  });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  Object.values(api).forEach((f) => f.mockReset());
});

const node = (
  id: string,
  name: string,
  parent: string | null,
  children: BrokerTreeNode[] = [],
): BrokerTreeNode => ({
  id,
  name,
  status: 'APPROVED',
  parentBrokerId: parent,
  childCount: children.length,
  subtreeCount: children.length + children.reduce((n, c) => n + c.subtreeCount, 0),
  children,
});
const tree = [node('c1', 'Chetan', 'me1', [node('g1', 'Gita', 'c1')])];

describe('BrokerNetworkPage', () => {
  it('lists the subtree; only direct children have an edit button', async () => {
    api.network.mockResolvedValue(tree);
    renderBroker(<BrokerNetworkPage />);
    expect(await screen.findByText('Chetan')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit rules for Chetan' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Expand Chetan' }));
    expect(screen.getByText('Gita')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit rules for Gita' })).toBeNull();
  });

  it('invites a child broker', async () => {
    api.network.mockResolvedValue([]);
    api.invite.mockResolvedValue(me({ status: 'INVITED' }));
    renderBroker(<BrokerNetworkPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Invite a broker' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Dev' } });
    fireEvent.change(within(dialog).getByLabelText(/^Phone/), { target: { value: '9822222222' } });
    fireEvent.change(within(dialog).getByLabelText(/^Email/), { target: { value: 'dev@x.in' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send invite' }));
    await waitFor(() =>
      expect(api.invite).toHaveBeenCalledWith({
        name: 'Dev',
        phone: '9822222222',
        email: 'dev@x.in',
      }),
    );
  });

  it('resends a pending invite', async () => {
    api.network.mockResolvedValue([]);
    api.invites.mockResolvedValue([
      me({ id: 'i1', name: 'Dev', status: 'INVITED', email: 'dev@x.in' }),
    ]);
    api.resendInvite.mockResolvedValue(me());
    renderBroker(<BrokerNetworkPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Resend invite to Dev' }));
    await waitFor(() => expect(api.resendInvite).toHaveBeenCalledWith('i1'));
  });

  it('saves a direct child commission rule and shows the API refusal', async () => {
    api.network.mockResolvedValue(tree);
    api.setChildCommission.mockRejectedValueOnce(new Error('Cut is above your own share'));
    renderBroker(<BrokerNetworkPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit rules for Chetan' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(await within(dialog).findByRole('button', { name: 'Save commission rule' }));
    expect(await within(dialog).findByText('Cut is above your own share')).toBeInTheDocument();
    api.setChildCommission.mockResolvedValue({
      brokerId: 'c1',
      poolRule: null,
      commissionRule: { marginCut: 20, paymentCut: 10, trainingCut: 10 },
      sellRights: [],
      effectiveSellRights: [],
      updatedAt: null,
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save commission rule' }));
    await waitFor(() =>
      expect(api.setChildCommission).toHaveBeenLastCalledWith('c1', {
        marginCut: 20,
        paymentCut: 10,
        trainingCut: 10,
      }),
    );
  });

  it('opens a child with no rules record yet', async () => {
    api.network.mockResolvedValue(tree);
    api.myRules.mockResolvedValue({
      brokerId: 'me1',
      poolRule: null,
      commissionRule: null,
      sellRights: null,
      effectiveSellRights: null,
      updatedAt: null,
    });
    api.childRules.mockResolvedValue({
      brokerId: 'c1',
      poolRule: null,
      commissionRule: null,
      sellRights: null,
      effectiveSellRights: null,
      updatedAt: null,
    });
    renderBroker(<BrokerNetworkPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit rules for Chetan' }));
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('No plans allowed yet.')).toBeInTheDocument();
  });

  it('offers only the plans the broker may sell when editing a child sell rights', async () => {
    api.network.mockResolvedValue(tree);
    api.setChildSellRights.mockResolvedValue({
      brokerId: 'c1',
      poolRule: null,
      commissionRule: null,
      sellRights: [],
      effectiveSellRights: [],
      updatedAt: null,
    });
    renderBroker(<BrokerNetworkPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Edit rules for Chetan' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(await within(dialog).findByLabelText('Add plan'));
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['PRO']);
  });

  it('networkPageChildInviteShowsLink', async () => {
    api.network.mockResolvedValue([]);
    api.invite.mockResolvedValue(me({ status: 'INVITED', inviteLink: 'https://x.in/accept?t=1' }));
    renderBroker(<BrokerNetworkPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Invite a broker' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Dev' } });
    fireEvent.change(within(dialog).getByLabelText(/^Phone/), { target: { value: '9822222222' } });
    fireEvent.change(within(dialog).getByLabelText(/^Email/), { target: { value: 'dev@x.in' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send invite' }));
    expect(await within(dialog).findByLabelText('Link')).toHaveValue('https://x.in/accept?t=1');
  });

  it('shows the link a resend returns', async () => {
    api.network.mockResolvedValue([]);
    api.invites.mockResolvedValue([me({ id: 'i1', name: 'Dev', status: 'INVITED' })]);
    api.resendInvite.mockResolvedValue(me({ inviteLink: 'https://x.in/again' }));
    renderBroker(<BrokerNetworkPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Resend invite to Dev' }));
    expect(await screen.findByLabelText('Link')).toHaveValue('https://x.in/again');
  });

  it('hides the resend link on dismiss', async () => {
    api.network.mockResolvedValue([]);
    api.invites.mockResolvedValue([me({ id: 'i1', name: 'Dev', status: 'INVITED' })]);
    api.resendInvite.mockResolvedValue(me({ inviteLink: 'https://x.in/again' }));
    renderBroker(<BrokerNetworkPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Resend invite to Dev' }));
    await screen.findByLabelText('Link');
    fireEvent.click(screen.getByRole('button', { name: 'Hide link' }));
    await waitFor(() => expect(screen.queryByLabelText('Link')).toBeNull());
  });

  it('shows no link after the invite modal is closed and reopened', async () => {
    api.network.mockResolvedValue([]);
    api.invite.mockResolvedValue(me({ status: 'INVITED', inviteLink: 'https://x.in/accept?t=1' }));
    renderBroker(<BrokerNetworkPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Invite a broker' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Dev' } });
    fireEvent.change(within(dialog).getByLabelText(/^Phone/), { target: { value: '9822222222' } });
    fireEvent.change(within(dialog).getByLabelText(/^Email/), { target: { value: 'dev@x.in' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send invite' }));
    await within(dialog).findByLabelText('Link');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByLabelText('Link')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Invite a broker' }));
    expect(screen.queryByLabelText('Link')).toBeNull();
  });
});
