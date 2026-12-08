// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrokerVoucherPreviewResponse, BrokerVoucherResponse } from '../model/types';
import { renderBroker } from '../testing/renderBroker';
import { BrokerVouchersPage } from './BrokerVouchersPage';

const api = vi.hoisted(() => ({
  vouchers: vi.fn(),
  myRules: vi.fn(),
  previewVoucher: vi.fn(),
  createVoucher: vi.fn(),
  setVoucherActive: vi.fn(),
}));
vi.mock('../api/broker.api', () => ({
  brokerApi: api,
  onBrokerUnauthorized: () => () => undefined,
}));

const voucher = (over: Partial<BrokerVoucherResponse> = {}): BrokerVoucherResponse => ({
  id: 'v1',
  code: 'ASHA-10',
  planCode: 'PRO',
  planName: 'Pro',
  type: 'PERCENT_OFF',
  value: 10,
  maxRedemptions: 5,
  reservedCount: 0,
  redemptionCount: 2,
  validFrom: null,
  validTo: null,
  active: true,
  note: null,
  createdAt: '2026-12-01T10:00:00Z',
  ...over,
});
const preview = (
  over: Partial<BrokerVoucherPreviewResponse> = {},
): BrokerVoucherPreviewResponse => ({
  planCode: 'PRO',
  planName: 'Pro',
  price: 8000,
  discount: 800,
  priceAfter: 7200,
  maxDiscountPercent: 15,
  maxDiscountAmount: 1200,
  withinRights: true,
  message: null,
  ...over,
});

beforeEach(() => {
  api.vouchers.mockResolvedValue([voucher()]);
  api.myRules.mockResolvedValue({
    brokerId: 'me1',
    poolRule: null,
    commissionRule: null,
    sellRights: [],
    effectiveSellRights: [{ planCode: 'PRO', maxDiscountPercent: 15 }],
    updatedAt: null,
  });
  api.previewVoucher.mockResolvedValue(preview());
});
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});

async function startForm() {
  renderBroker(<BrokerVouchersPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'New voucher' }));
  return screen.findByLabelText(/^Discount value/);
}

describe('BrokerVouchersPage', () => {
  it('lists vouchers and deactivates one', async () => {
    api.setVoucherActive.mockResolvedValue(voucher({ active: false }));
    renderBroker(<BrokerVouchersPage />);
    expect(await screen.findByText('ASHA-10')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate ASHA-10' }));
    await waitFor(() => expect(api.setVoucherActive).toHaveBeenCalledWith('v1', false));
  });

  it('previews once, after typing stops, and shows the API figures verbatim', async () => {
    const value = await startForm();
    fireEvent.change(value, { target: { value: '1' } });
    fireEvent.change(value, { target: { value: '10' } });
    expect(await screen.findByText('₹7,200.00')).toBeInTheDocument();
    expect(screen.getByText('₹8,000.00')).toBeInTheDocument();
    expect(screen.getByText('₹800.00')).toBeInTheDocument();
    expect(screen.getByText('15%')).toBeInTheDocument();
    expect(api.previewVoucher).toHaveBeenCalledTimes(1);
    expect(api.previewVoucher).toHaveBeenCalledWith({
      planCode: 'PRO',
      type: 'PERCENT_OFF',
      value: 10,
    });
  });

  it('only offers plans from the effective rights', async () => {
    await startForm();
    await waitFor(() => expect(screen.getByLabelText('Plan')).toHaveTextContent('PRO'));
    fireEvent.click(screen.getByLabelText('Plan'));
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['PRO']);
  });

  it('disables create when the discount is outside the rights, with the API message', async () => {
    api.previewVoucher.mockResolvedValue(
      preview({ withinRights: false, message: 'Above your 15% limit' }),
    );
    const value = await startForm();
    fireEvent.change(value, { target: { value: '50' } });
    expect(await screen.findByText('Above your 15% limit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create voucher' })).toBeDisabled();
  });

  it('creates a voucher, shows the code and copies it', async () => {
    api.createVoucher.mockResolvedValue(voucher({ id: 'v2', code: 'NEW-CODE' }));
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const value = await startForm();
    fireEvent.change(value, { target: { value: '10' } });
    await screen.findByText('₹7,200.00');
    fireEvent.click(screen.getByRole('button', { name: 'Create voucher' }));
    await waitFor(() =>
      expect(api.createVoucher).toHaveBeenCalledWith({
        planCode: 'PRO',
        type: 'PERCENT_OFF',
        value: 10,
        maxRedemptions: null,
        validFrom: null,
        validTo: null,
        note: null,
      }),
    );
    expect(await screen.findByText('NEW-CODE')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Copy NEW-CODE' }));
    expect(writeText).toHaveBeenCalledWith('NEW-CODE');
  });

  it('shows the API error when creating fails', async () => {
    api.createVoucher.mockRejectedValue(new Error('Voucher limit reached'));
    const value = await startForm();
    fireEvent.change(value, { target: { value: '10' } });
    await screen.findByText('₹7,200.00');
    fireEvent.click(screen.getByRole('button', { name: 'Create voucher' }));
    expect(await screen.findByText('Voucher limit reached')).toBeInTheDocument();
  });
});
