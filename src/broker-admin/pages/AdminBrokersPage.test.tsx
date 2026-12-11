// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { broker } from '../testing/fixtures';
import { renderAdmin } from '../testing/renderAdmin';
import { AdminBrokersPage } from './AdminBrokersPage';

const list = vi.fn();
const invite = vi.fn();
const approve = vi.fn();
const reject = vi.fn();
const suspend = vi.fn();
const reinstate = vi.fn();
const withdrawInvite = vi.fn();
vi.mock('../api/brokerAdmin.api', () => ({
  brokerAdminApi: {
    list: (s: unknown) => list(s),
    invite: (b: unknown) => invite(b),
    approve: (id: string) => approve(id),
    reject: (id: string, r: string) => reject(id, r),
    suspend: (id: string, r: string) => suspend(id, r),
    reinstate: (id: string, r: string) => reinstate(id, r),
    withdrawInvite: (id: string, r: string) => withdrawInvite(id, r),
  },
}));
afterEach(() => {
  cleanup();
  list.mockReset();
  invite.mockReset();
  [approve, reject, suspend, reinstate, withdrawInvite].forEach((m) => m.mockReset());
});

const rows = [
  broker({ id: 'b1', name: 'Asha', status: 'PENDING' }),
  broker({
    id: 'b2',
    name: 'Ravi',
    email: 'ravi@x.in',
    status: 'SUSPENDED',
    statusReason: 'Fraud',
  }),
];

describe('AdminBrokersPage', () => {
  it('lists brokers with their status and reason', async () => {
    list.mockResolvedValue(rows);
    renderAdmin(<AdminBrokersPage />);
    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect(screen.getByText('Pending approval')).toBeInTheDocument();
    expect(screen.getByText('Suspended')).toBeInTheDocument();
    expect(screen.getByText('Fraud')).toBeInTheDocument();
  });

  it('filters by status through the API', async () => {
    list.mockResolvedValue(rows);
    renderAdmin(<AdminBrokersPage />);
    await screen.findByText('Asha');
    fireEvent.click(screen.getByLabelText('Status'));
    fireEvent.click(await screen.findByRole('option', { name: 'Suspended' }));
    await waitFor(() => expect(list).toHaveBeenLastCalledWith('SUSPENDED'));
  });

  it('filters by level without calling the API again', async () => {
    list.mockResolvedValue([
      broker({ id: 't', name: 'Top Tara' }),
      broker({ id: 'c', name: 'Child Chitra', parentBrokerId: 't', level: 1 }),
      broker({ id: 's', name: 'Sub Sana', parentBrokerId: 'c', level: 2 }),
    ]);
    renderAdmin(<AdminBrokersPage />);
    await screen.findByText('Top Tara');
    fireEvent.click(screen.getByLabelText('Level'));
    fireEvent.click(await screen.findByRole('option', { name: 'Child broker (level 1)' }));
    expect(screen.getByText('Child Chitra')).toBeInTheDocument();
    expect(screen.queryByText('Top Tara')).not.toBeInTheDocument();
    expect(screen.queryByText('Sub Sana')).not.toBeInTheDocument();
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('offers the action that fits each status, and asks for a reason first', async () => {
    list.mockResolvedValue([
      broker({ id: 'a', name: 'Appr', status: 'APPROVED' }),
      broker({ id: 's', name: 'Susp', status: 'SUSPENDED' }),
      broker({ id: 'i', name: 'Inv', status: 'INVITED' }),
      broker({ id: 'p', name: 'Pend', status: 'PENDING' }),
    ]);
    suspend.mockResolvedValue(broker({}));
    withdrawInvite.mockResolvedValue(broker({}));
    approve.mockResolvedValue(broker({}));
    renderAdmin(<AdminBrokersPage />);
    await screen.findByText('Appr');
    expect(screen.getAllByRole('button', { name: 'Deactivate' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Activate' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Withdraw invite' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Reject' })).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Fraud check' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Deactivate broker' }));
    await waitFor(() => expect(suspend).toHaveBeenCalledWith('a', 'Fraud check'));

    fireEvent.click(screen.getByRole('button', { name: 'Withdraw invite' }));
    const d2 = await screen.findByRole('dialog');
    fireEvent.change(within(d2).getByRole('textbox'), { target: { value: 'Wrong email' } });
    fireEvent.click(within(d2).getByRole('button', { name: 'Withdraw invite' }));
    await waitFor(() => expect(withdrawInvite).toHaveBeenCalledWith('i', 'Wrong email'));

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(approve).toHaveBeenCalledWith('p'));
  });

  it('invites a top-level broker', async () => {
    list.mockResolvedValue([]);
    invite.mockResolvedValue(broker({ status: 'INVITED' }));
    renderAdmin(<AdminBrokersPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Invite top-level broker' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Meera' } });
    fireEvent.change(within(dialog).getByLabelText(/^Phone/), { target: { value: '9811111111' } });
    fireEvent.change(within(dialog).getByLabelText(/^Email/), { target: { value: 'Meera@X.in' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send invite' }));
    await waitFor(() =>
      expect(invite).toHaveBeenCalledWith({
        name: 'Meera',
        phone: '9811111111',
        email: 'meera@x.in',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('shows the API error and keeps the dialog open', async () => {
    list.mockResolvedValue([]);
    invite.mockRejectedValue(new Error('Email already used by a broker'));
    renderAdmin(<AdminBrokersPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Invite top-level broker' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: 'Meera' } });
    fireEvent.change(within(dialog).getByLabelText(/^Phone/), { target: { value: '9811111111' } });
    fireEvent.change(within(dialog).getByLabelText(/^Email/), { target: { value: 'm@x.in' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send invite' }));
    expect(await within(dialog).findByText('Email already used by a broker')).toBeInTheDocument();
  });
});
