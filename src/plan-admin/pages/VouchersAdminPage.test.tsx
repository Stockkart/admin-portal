// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderAdmin } from '../../broker-admin/testing/renderAdmin';
import { VouchersAdminPage } from './VouchersAdminPage';

const api = vi.hoisted(() => ({
  listAddOns: vi.fn(),
  listVouchers: vi.fn(),
  listPlans: vi.fn(),
}));
vi.mock('../api/admin.api', () => ({ planAdminApi: api }));

const addOn = (code: string, name: string, grantType: string) => ({
  code,
  name,
  grantType,
  active: true,
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('VouchersAdminPage', () => {
  it('shows the broker cut on its own line under "No discount"', async () => {
    api.listAddOns.mockResolvedValue([]);
    api.listVouchers.mockResolvedValue([
      {
        id: 'v1',
        code: 'HR-1',
        target: 'PLAN',
        planCode: 'HR_TEAM',
        type: 'FLAT_OFF',
        value: 0,
        quantity: 1,
        reservedCount: 0,
        redemptionCount: 0,
        active: true,
        cutBrokerId: 'b1',
        cutBrokerName: 'Test Broker',
        cutType: 'PERCENT',
        cutValue: 10,
      },
    ]);
    renderAdmin(<VouchersAdminPage />);
    expect(await screen.findByText('No discount')).toBeInTheDocument();
    // A paragraph, so it cannot run on from the discount.
    expect(screen.getByText('Broker cut: Test Broker · 10%').tagName).toBe('P');
  });

  it('offers no extra-staff add-on, in the list filter or when creating', async () => {
    api.listAddOns.mockResolvedValue([
      addOn('SEAT', 'Extra user', 'SEATS'),
      addOn('HR_STAFF', 'Extra staff', 'STAFF'),
    ]);
    api.listVouchers.mockResolvedValue([]);
    api.listPlans.mockResolvedValue([]);
    renderAdmin(<VouchersAdminPage />);
    const createButton = screen.getByRole('button', { name: 'Create vouchers' });
    await waitFor(() => expect(createButton).toBeEnabled());

    fireEvent.click(screen.getByRole('button', { name: /^Add-on/ }));
    expect(screen.getByRole('option', { name: 'Extra user' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Extra staff/ })).toBeNull();
    fireEvent.click(screen.getByRole('option', { name: 'Extra user' }));

    fireEvent.click(createButton);
    // The page filter and the form both have an "Add-on" dropdown; the form's comes last.
    fireEvent.click(screen.getAllByRole('button', { name: /^Add-on/ }).at(-1) as HTMLElement);
    expect(screen.getByRole('option', { name: /Extra user/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Extra staff/ })).toBeNull();
  });
});
