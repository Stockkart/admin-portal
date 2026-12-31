// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminAddOn } from '@inventory-platform/plan/types';
import { AddOnFormModal } from './AddOnFormModal';

const save = vi.fn();
const plans = vi.fn();

vi.mock('@inventory-platform/api-client', () => ({ isApiError: () => false }));
vi.mock('../../queries/admin.hooks', () => ({
  useAdminPlansQuery: () => plans(),
  useSaveAddOnMutation: () => ({ mutate: save, reset: vi.fn() }),
}));

const hrPlan = {
  id: 'p1',
  code: 'HR_ATTENDANCE',
  planName: 'Attendance',
  verticalId: 'hr',
  active: true,
};
const normalPlan = { id: 'p2', code: 'PRO', planName: 'Pro', verticalId: null };

const pick = (field: RegExp, option: string) => {
  fireEvent.click(screen.getByRole('button', { name: field }));
  fireEvent.click(screen.getByRole('option', { name: option }));
};
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => plans.mockReturnValue({ data: [hrPlan, normalPlan] }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AddOnFormModal extra staff', () => {
  it('offers HR plans only and sends an HR yearly staff add-on', () => {
    render(<AddOnFormModal open addOn={null} onClose={vi.fn()} />);
    pick(/Add-on type/, 'Extra staff');
    expect(screen.getByRole('button', { name: /Business type/ })).toBeDisabled();
    type(/^Code/, 'HR_STAFF');
    type(/^Name/, 'Extra staff');
    type(/^Price/, '10');
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(screen.getByText('Choose the HR plan this goes with.')).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /HR plan/ }));
    expect(screen.queryByRole('option', { name: 'Pro' })).toBeNull();
    fireEvent.click(screen.getByRole('option', { name: 'Attendance' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(save).toHaveBeenCalledWith(
      {
        id: null,
        body: expect.objectContaining({
          grantType: 'STAFF',
          verticalId: 'hr',
          planCode: 'HR_ATTENDANCE',
          grantsQuantity: 1,
          billingType: 'ANNUAL',
        }),
      },
      expect.anything(),
    );
  });

  it('says to create an HR plan when there is none', () => {
    plans.mockReturnValue({ data: [normalPlan] });
    render(<AddOnFormModal open addOn={null} onClose={vi.fn()} />);
    pick(/Add-on type/, 'Extra staff');
    expect(screen.getByText(/There is no HR plan yet/)).toBeInTheDocument();
  });

  it('shows the business type and plan read-only when editing', () => {
    const addOn = {
      id: 'a1',
      code: 'HR_STAFF',
      name: 'Extra staff',
      price: 10,
      grantType: 'STAFF',
      grantsQuantity: 1,
      stackable: true,
      verticalId: 'hr',
      planCode: 'HR_ATTENDANCE',
    } as AdminAddOn;
    render(<AddOnFormModal open addOn={addOn} onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Business type/ })).toBeDisabled();
    const plan = screen.getByRole('button', { name: /HR plan/ });
    expect(plan).toBeDisabled();
    expect(plan).toHaveTextContent('Attendance');
  });
});
