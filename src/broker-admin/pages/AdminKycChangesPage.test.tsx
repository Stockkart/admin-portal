// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { kycChange } from '../../broker/testing/fixtures';
import { renderAdmin } from '../testing/renderAdmin';
import { AdminKycChangesPage } from './AdminKycChangesPage';

const api = vi.hoisted(() => ({
  kycChanges: vi.fn(),
  approveKycChange: vi.fn(),
  rejectKycChange: vi.fn(),
}));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});

const change = kycChange();

describe('AdminKycChangesPage', () => {
  it('shows only the changed fields, current beside requested, masked', async () => {
    api.kycChanges.mockResolvedValue([change]);
    renderAdmin(<AdminKycChangesPage />);
    expect(await screen.findByText('ICICI')).toBeInTheDocument();
    expect(screen.getByText('Asha')).toBeInTheDocument();
    expect(screen.getByText('HDFC')).toBeInTheDocument();
    expect(screen.getByText('••••9999')).toBeInTheDocument();
    expect(screen.getByText('••••6621')).toBeInTheDocument();
    expect(screen.queryByText('12 MG Road')).toBeNull();
  });

  it('approves', async () => {
    api.kycChanges.mockResolvedValue([change]);
    api.approveKycChange.mockResolvedValue(change);
    renderAdmin(<AdminKycChangesPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(api.approveKycChange).toHaveBeenCalledWith('c1'));
  });

  it('shows the server refusal verbatim', async () => {
    api.kycChanges.mockResolvedValue([change]);
    api.approveKycChange.mockRejectedValue(new Error('Broker has an open withdrawal.'));
    renderAdmin(<AdminKycChangesPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('Broker has an open withdrawal.')).toBeInTheDocument();
  });

  it('disables both buttons while a decision is in flight', async () => {
    api.kycChanges.mockResolvedValue([change]);
    api.approveKycChange.mockReturnValue(new Promise(() => undefined));
    renderAdmin(<AdminKycChangesPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Approve' })).toBeDisabled());
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled();
  });

  it('rejects with a reason', async () => {
    api.kycChanges.mockResolvedValue([change]);
    api.rejectKycChange.mockResolvedValue(change);
    renderAdmin(<AdminKycChangesPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Mismatch' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reject change' }));
    await waitFor(() => expect(api.rejectKycChange).toHaveBeenCalledWith('c1', 'Mismatch'));
  });
});
