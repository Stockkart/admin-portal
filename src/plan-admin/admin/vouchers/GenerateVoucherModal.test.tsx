// @vitest-environment jsdom
import { onlineManager } from '@tanstack/react-query';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderAdmin } from '../../../broker-admin/testing/renderAdmin';
import { broker } from '../../../broker-admin/testing/fixtures';
import { GenerateVoucherModal } from './GenerateVoucherModal';

const api = vi.hoisted(() => ({
  listPlans: vi.fn(),
  previewPlanVoucher: vi.fn(),
  generateVouchers: vi.fn(),
  listBrokers: vi.fn(),
}));
vi.mock('../../api/admin.api', () => ({ planAdminApi: api }));
vi.mock('../../../broker-admin/api/brokerAdmin.api', () => ({
  brokerAdminApi: { list: api.listBrokers },
}));

const plan = (code: string, planName: string, verticalId: string | null) => ({
  id: code,
  code,
  planName,
  verticalId,
  active: true,
});

const preview = (over = {}) => ({
  planCode: 'HR_TEAM',
  planName: 'Team',
  price: 1000,
  discount: 0,
  priceAfter: 1000,
  basePrice: 500,
  floor: 500,
  maxFlat: 500,
  maxPercent: 50,
  allowed: true,
  message: null,
  cutAmount: 84.75,
  cutMax: 423.73,
  cutAllowed: true,
  cutMessage: null,
  ...over,
});

beforeEach(() => {
  api.listPlans.mockResolvedValue([
    plan('HR_TEAM', 'Team', 'hr'),
    plan('STARTER', 'Starter', null),
  ]);
  api.listBrokers.mockResolvedValue([broker({ status: 'APPROVED', name: 'Test Broker' })]);
  api.previewPlanVoucher.mockResolvedValue(preview());
  api.generateVouchers.mockResolvedValue([{ code: 'X-1' }]);
});
afterEach(() => {
  onlineManager.setOnline(true);
  cleanup();
  vi.clearAllMocks();
});

const pick = (field: RegExp, option: string | RegExp) => {
  fireEvent.click(screen.getByRole('button', { name: field }));
  fireEvent.click(screen.getByRole('option', { name: option }));
};

async function choosePlan(name: string) {
  pick(/Applies to/, 'Plan');
  await waitFor(() => expect(screen.getByRole('button', { name: /^Plan/ })).toBeEnabled());
  pick(/^Plan/, name);
}

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function fillCut() {
  await waitFor(() => expect(screen.getByRole('button', { name: /^Broker/ })).toBeEnabled());
  pick(/^Broker/, /Test Broker/);
  type(/^Cut \(%\)/, '10');
}

const show = () =>
  renderAdmin(<GenerateVoucherModal open addOns={[]} defaultAddOnCode="" onClose={vi.fn()} />);
// The "Create" mode dropdown shares the name, so take the footer button, which comes last.
const create = () => screen.getAllByRole('button', { name: 'Create' }).at(-1) as HTMLElement;

describe('GenerateVoucherModal broker cut', () => {
  it('appears only for an HR plan, lists approved brokers, and is cleared by a normal plan', async () => {
    show();
    await choosePlan('Starter');
    expect(screen.queryByRole('button', { name: /^Broker/ })).toBeNull();
    expect(api.listBrokers).not.toHaveBeenCalled();

    pick(/^Plan/, 'Team');
    await fillCut();
    expect(api.listBrokers).toHaveBeenCalledWith('APPROVED');
    expect(screen.getByText('A percentage is taken on the price without GST.')).toBeInTheDocument();

    pick(/^Plan/, 'Starter');
    expect(screen.queryByLabelText(/^Cut \(%\)/)).toBeNull();
    type(/^Percent/, '5');
    await waitFor(() => expect(create()).toBeEnabled());
    fireEvent.click(create());
    await waitFor(() => expect(api.generateVouchers).toHaveBeenCalled());
    const body = api.generateVouchers.mock.calls[0]![0];
    expect(body).toMatchObject({ planCode: 'STARTER', value: 5 });
    expect(body).not.toHaveProperty('cutBrokerId');
    expect(body).not.toHaveProperty('cutType');
    expect(body).not.toHaveProperty('cutValue');
  });

  it('shows the API amounts and creates with a 0 discount and the cut', async () => {
    show();
    await choosePlan('Team');
    await fillCut();
    expect(
      await screen.findByText('Broker gets ₹84.75 · most allowed ₹423.73'),
    ).toBeInTheDocument();
    fireEvent.click(create());
    await waitFor(() => expect(api.generateVouchers).toHaveBeenCalled());
    expect(api.generateVouchers.mock.calls[0]![0]).toMatchObject({
      value: 0,
      cutBrokerId: 'b1',
      cutType: 'PERCENT',
      cutValue: 10,
    });
  });

  it('blocks creation and shows cutMessage when the cut is not allowed', async () => {
    api.previewPlanVoucher.mockResolvedValue(
      preview({ cutAllowed: false, cutMessage: 'This cut is too big.' }),
    );
    show();
    await choosePlan('Team');
    await fillCut();
    expect(await screen.findByText('This cut is too big.')).toBeInTheDocument();
    expect(create()).toBeDisabled();
  });

  it('shows why the preview was refused', async () => {
    api.previewPlanVoucher.mockRejectedValue(new Error('Team has no base price'));
    show();
    await choosePlan('Team');
    await fillCut();
    expect(await screen.findByText('Team has no base price')).toBeInTheDocument();
    expect(create()).toBeDisabled();
  });

  it('blocks creation while offline leaves the discount unchecked', async () => {
    show();
    await choosePlan('Starter');
    onlineManager.setOnline(false);
    type(/^Percent/, '5');
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(api.previewPlanVoucher).not.toHaveBeenCalled();
    expect(create()).toBeDisabled();
  });

  it('blocks creation when the answer does not say the cut is allowed', async () => {
    api.previewPlanVoucher.mockResolvedValue(preview({ cutAllowed: undefined }));
    show();
    await choosePlan('Team');
    await fillCut();
    expect(
      await screen.findByText('Could not check the broker cut. Try again.'),
    ).toBeInTheDocument();
    expect(create()).toBeDisabled();
  });

  it('ignores a late answer to an outdated cut', async () => {
    let answerOld: (value: unknown) => void = () => undefined;
    api.previewPlanVoucher
      .mockImplementationOnce(() => new Promise((resolve) => (answerOld = resolve)))
      .mockResolvedValue(preview({ cutAmount: 200 }));
    show();
    await choosePlan('Team');
    await fillCut();
    await waitFor(() => expect(api.previewPlanVoucher).toHaveBeenCalledTimes(1));
    type(/^Cut \(%\)/, '20');
    expect(await screen.findByText(/Broker gets ₹200.00/)).toBeInTheDocument();
    answerOld(preview({ cutAmount: 100 }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByText(/Broker gets ₹100.00/)).toBeNull();
    expect(screen.getByText(/Broker gets ₹200.00/)).toBeInTheDocument();
  });
});
