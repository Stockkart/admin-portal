// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderAdmin } from '../testing/renderAdmin';
import { SellRightsEditor } from './SellRightsEditor';

const api = vi.hoisted(() => ({ sellRightPreview: vi.fn() }));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
afterEach(() => {
  cleanup();
  api.sellRightPreview.mockReset();
});

const plans = [{ code: 'STARTER', name: 'Starter' }];
const preview = (over: object = {}) => ({
  planCode: 'STARTER',
  planName: 'Starter',
  price: 7999,
  basePrice: 4999,
  discount: 799.9,
  priceAfter: 7199.1,
  maxPercent: 37.5,
  maxAmount: 3000,
  withinLimit: true,
  message: null,
  ...over,
});
const setup = () =>
  renderAdmin(
    <SellRightsEditor
      plans={plans}
      initial={[{ planCode: 'STARTER', maxDiscountPercent: 10 }]}
      onSubmit={vi.fn()}
      showCalc
    />,
  );

describe('SellRightsEditor calculation', () => {
  it('shows the discount in rupees, the price after it and the highest allowed', async () => {
    api.sellRightPreview.mockResolvedValue(preview());
    setup();

    expect(await screen.findByText('₹799.90')).toBeInTheDocument();
    expect(api.sellRightPreview).toHaveBeenCalledWith('STARTER', 10);
    expect(screen.getByText('₹7,199.10')).toBeInTheDocument();
    expect(screen.getByText('37.5% (₹3,000.00)')).toBeInTheDocument();
    expect(screen.getByText('Within limit')).toBeInTheDocument();
  });

  it('flags a percent above what keeps the plan at its base price', async () => {
    api.sellRightPreview.mockResolvedValue(
      preview({ discount: 7999, priceAfter: 0, withinLimit: false }),
    );
    setup();

    expect(await screen.findByText('Above limit')).toBeInTheDocument();
    expect(screen.getByText('₹0.00')).toBeInTheDocument();
  });

  it('asks again with the percent typed', async () => {
    api.sellRightPreview.mockResolvedValue(preview());
    setup();
    await screen.findByText('₹799.90');

    fireEvent.change(screen.getByLabelText('Starter maximum discount %'), {
      target: { value: '20' },
    });

    await vi.waitFor(() => expect(api.sellRightPreview).toHaveBeenCalledWith('STARTER', 20));
  });

  it('shows the reason when the plan has no price', async () => {
    api.sellRightPreview.mockResolvedValue({
      planCode: 'STARTER',
      planName: 'Starter',
      message: 'This plan has no price yet',
    });
    setup();

    expect(await screen.findByText('This plan has no price yet')).toBeInTheDocument();
  });

  it('asks nothing for a percent that is not a number', () => {
    renderAdmin(
      <SellRightsEditor
        plans={plans}
        initial={[{ planCode: 'STARTER', maxDiscountPercent: 10 }]}
        onSubmit={vi.fn()}
        showCalc
      />,
    );
    fireEvent.change(screen.getByLabelText('Starter maximum discount %'), {
      target: { value: '' },
    });
    api.sellRightPreview.mockClear();
    fireEvent.change(screen.getByLabelText('Starter maximum discount %'), {
      target: { value: '' },
    });

    expect(api.sellRightPreview).not.toHaveBeenCalled();
  });
});
