// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderAdmin } from '../testing/renderAdmin';
import { PoolPreview } from './PoolPreview';

const api = vi.hoisted(() => ({ poolPreview: vi.fn() }));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
afterEach(() => {
  cleanup();
  api.poolPreview.mockReset();
});

const plans = [
  { code: 'STARTER', name: 'Starter' },
  { code: 'PRO', name: 'Pro' },
];
const rule = { marginPct: 10, paymentBonusPct: 50, trainingBonusPct: 20 };

describe('PoolPreview', () => {
  it('shows the API figures for the first plan and the entered percentages', async () => {
    api.poolPreview.mockResolvedValue({
      planCode: 'STARTER',
      planName: 'Starter',
      shopPays: 1180,
      basePrice: 590,
      gstRatePercent: 18,
      saleExGst: 1000,
      baseExGst: 500,
      aboveBase: 500,
      margin: 50,
      payment: 250,
      training: 100,
      total: 400,
      message: null,
    });
    renderAdmin(<PoolPreview plans={plans} rule={rule} />);

    expect(await screen.findByText('₹400.00')).toBeInTheDocument();
    expect(api.poolPreview).toHaveBeenCalledWith('STARTER', rule);
    expect(screen.getByText('₹1,180.00')).toBeInTheDocument();
    expect(screen.getByText('₹50.00')).toBeInTheDocument();
    expect(screen.getByText('₹250.00')).toBeInTheDocument();
    expect(screen.getByText('₹100.00')).toBeInTheDocument();
    expect(screen.getByText(/Starter/)).toBeInTheDocument();
  });

  it('shows the working: GST taken out, the base price and what the margin is taken of', async () => {
    api.poolPreview.mockResolvedValue({
      planCode: 'STARTER',
      planName: 'Starter',
      shopPays: 1180,
      basePrice: 590,
      gstRatePercent: 18,
      saleExGst: 1000,
      baseExGst: 500,
      aboveBase: 500,
      margin: 50,
      payment: 250,
      training: 100,
      total: 400,
      message: null,
    });
    renderAdmin(<PoolPreview plans={plans} rule={rule} />);

    expect(await screen.findByText('At 18% GST')).toBeInTheDocument();
    expect(screen.getByText('₹1,000.00')).toBeInTheDocument();
    expect(screen.getAllByText('₹500.00')).toHaveLength(2); // base price and the amount above it
    expect(screen.getByText('10% of ₹500.00')).toBeInTheDocument();
    expect(screen.getByText('50% of ₹500.00')).toBeInTheDocument();
    expect(
      screen.getByText('20% of ₹500.00, held until training is signed off'),
    ).toBeInTheDocument();
  });

  it('shows the API message when the plan cannot pay a broker', async () => {
    api.poolPreview.mockResolvedValue({
      planCode: 'STARTER',
      planName: 'Starter',
      shopPays: 1180,
      message: 'This plan has no base price yet, so no broker would be paid on it',
    });
    renderAdmin(<PoolPreview plans={plans} rule={rule} />);

    expect(await screen.findByText(/no base price yet/)).toBeInTheDocument();
  });

  it('shows the server reason when the percentages cannot be saved', async () => {
    api.poolPreview.mockRejectedValue(
      new Error('Payment and training bonus together cannot be more than 100%'),
    );
    renderAdmin(<PoolPreview plans={plans} rule={{ ...rule, paymentBonusPct: 100 }} />);

    expect(
      await screen.findByText('Payment and training bonus together cannot be more than 100%'),
    ).toBeInTheDocument();
  });

  it('asks nothing until the percentages are valid numbers', () => {
    renderAdmin(<PoolPreview plans={plans} rule="Margin must be between 0 and 100." />);

    expect(api.poolPreview).not.toHaveBeenCalled();
    expect(screen.getByText('Enter valid percentages to see an example.')).toBeInTheDocument();
  });

  it('renders nothing without any plan', () => {
    const { container } = renderAdmin(<PoolPreview plans={[]} rule={rule} />);

    expect(container).toBeEmptyDOMElement();
  });
});
