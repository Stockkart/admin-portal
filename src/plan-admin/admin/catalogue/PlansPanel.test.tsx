// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdminPlan } from '@inventory-platform/plan/types';
import { PlansPanel } from './PlansPanel';

const save = vi.fn();
const setActive = vi.fn();
const plan: AdminPlan = {
  id: 'p1',
  code: 'HR_ATTENDANCE',
  planName: 'Attendance',
  price: 0,
  arcPrice: 100,
  basePrice: null,
  billingLimit: null,
  billCountLimit: null,
  smsLimit: null,
  whatsappLimit: null,
  userLimit: null,
  unlimited: false,
  linkedId: null,
  bestFor: null,
  verticalId: 'hr',
  staffLimit: 3,
  active: true,
};

vi.mock('@inventory-platform/api-client', () => ({ isApiError: () => false }));
vi.mock('../../queries/admin.hooks', () => ({
  useAdminPlansQuery: () => ({ data: [plan] }),
  useSavePlanMutation: () => ({ mutate: save, reset: vi.fn() }),
  useSetPlanActiveMutation: () => ({ mutate: setActive, reset: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('PlansPanel', () => {
  it('keeps the staff limit and business type when an HR plan is saved', () => {
    render(<PlansPanel />);
    expect(screen.getByText(/HR only/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: /Business type/ })).toBeDisabled();
    expect(screen.getByLabelText(/Staff included \(owner not counted\)/)).toHaveValue('3');
    expect(screen.getByText('Yearly, GST included')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(save).toHaveBeenCalledWith(
      { id: 'p1', body: expect.objectContaining({ verticalId: 'hr', staffLimit: 3 }) },
      expect.anything(),
    );
  });

  it('hides a plan without sending the plan, so its staff limit is left alone', () => {
    render(<PlansPanel />);
    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));
    const dialog = within(screen.getByRole('dialog'));
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: 'Old' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Hide' }));
    expect(setActive).toHaveBeenCalledWith(
      { id: 'p1', body: { active: false, reason: 'Old' } },
      expect.anything(),
    );
    expect(save).not.toHaveBeenCalled();
  });

  it('asks for staff only once HR only is chosen on a new plan', () => {
    render(<PlansPanel />);
    fireEvent.click(screen.getByRole('button', { name: 'New plan' }));
    expect(screen.queryByLabelText(/Staff included/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Business type/ }));
    fireEvent.click(screen.getByRole('option', { name: 'HR only' }));
    expect(screen.getByLabelText(/Staff included/)).toHaveValue('');
  });
});
