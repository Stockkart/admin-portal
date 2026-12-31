// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdminPlan } from '@inventory-platform/plan/types';
import { PlanFormModal } from './PlanFormModal';

const save = vi.fn();
vi.mock('@inventory-platform/api-client', () => ({ isApiError: () => false }));
vi.mock('../../queries/admin.hooks', () => ({
  useSavePlanMutation: () => ({ mutate: save, reset: vi.fn() }),
}));

const plan = (id: string, planName: string, over: Partial<AdminPlan> = {}): AdminPlan => ({
  id,
  code: id.toUpperCase(),
  planName,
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
  verticalId: null,
  active: true,
  ...over,
});

const plans = [plan('shop', 'Shop plan'), plan('team', 'Team plan', { verticalId: 'hr' })];

const pick = (field: RegExp, option: string | RegExp) => {
  fireEvent.click(screen.getByRole('button', { name: field }));
  fireEvent.click(screen.getByRole('option', { name: option }));
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('PlanFormModal upsell', () => {
  it('offers only plans of the chosen business type and clears the choice on a change', () => {
    render(<PlanFormModal open plan={null} plans={plans} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Upsell to/ }));
    expect(screen.queryByRole('option', { name: /Team plan/ })).toBeNull();
    fireEvent.click(screen.getByRole('option', { name: /Shop plan/ }));

    pick(/Business type/, 'HR only');
    expect(screen.getByRole('button', { name: /Upsell to/ })).toHaveTextContent('None');
    fireEvent.click(screen.getByRole('button', { name: /Upsell to/ }));
    expect(screen.queryByRole('option', { name: /Shop plan/ })).toBeNull();
    fireEvent.click(screen.getByRole('option', { name: /Team plan/ }));

    pick(/Business type/, 'All except HR');
    expect(screen.getByRole('button', { name: /Upsell to/ })).toHaveTextContent('None');
  });

  it('drops a saved link to the other business type, matching the "None" it shows', () => {
    const linked = plan('old', 'Old plan', { linkedId: 'team' });
    render(<PlanFormModal open plan={linked} plans={[...plans, linked]} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(save).toHaveBeenCalledWith(
      { id: 'old', body: expect.objectContaining({ linkedId: null }) },
      expect.anything(),
    );
  });
});
