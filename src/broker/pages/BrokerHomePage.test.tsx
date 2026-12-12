// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderBroker } from '../testing/renderBroker';
import { BrokerHomePage } from './BrokerHomePage';

const api = vi.hoisted(() => ({
  balance: vi.fn(),
  earnings: vi.fn(),
  notices: vi.fn(),
  readNotice: vi.fn(),
  myRules: vi.fn(),
  mySellRightPreview: vi.fn(),
}));
vi.mock('../api/broker.api', () => ({
  brokerApi: api,
  onBrokerUnauthorized: () => () => undefined,
}));
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});
beforeEach(() => {
  api.mySellRightPreview.mockResolvedValue([
    {
      planCode: 'PRO',
      planName: 'Pro plan',
      price: 7999,
      basePrice: 4999,
      maxAmount: 3000,
      discount: 2400,
      priceAfter: 5599,
      message: null,
    },
  ]);
  api.myRules.mockResolvedValue({
    brokerId: 'b1',
    poolRule: null,
    commissionRule: { marginCut: 30, paymentCut: 20, trainingCut: 10 },
    sellRights: [{ planCode: 'PRO', maxDiscountPercent: 90 }],
    effectiveSellRights: [{ planCode: 'PRO', maxDiscountPercent: 80 }],
    updatedAt: null,
  });
  api.balance.mockResolvedValue({
    available: 1234.5,
    heldTraining: 400,
    heldReview: 250,
    reversedTotal: 0,
    withdrawalPending: 0,
    withdrawnTotal: 0,
    debt: 0,
  });
  api.earnings.mockResolvedValue([
    {
      rowId: 'e1',
      orderId: 'o1',
      shopId: 's1',
      part: 'MARGIN',
      amount: 99,
      status: 'AVAILABLE',
      createdAt: '2026-12-01T10:00:00Z',
    },
  ]);
  api.notices.mockResolvedValue([
    { id: 'n1', text: 'New plan launched', createdAt: '2026-12-02T10:00:00Z', readAt: null },
    {
      id: 'n2',
      text: 'Old news',
      createdAt: '2026-11-02T10:00:00Z',
      readAt: '2026-11-03T10:00:00Z',
    },
  ]);
});

describe('BrokerHomePage', () => {
  it('shows the balance buckets exactly as the API sends them', async () => {
    renderBroker(<BrokerHomePage />);
    expect(await screen.findByText('₹1,234.50')).toBeInTheDocument();
    expect(screen.getByText('₹400.00')).toBeInTheDocument();
    expect(screen.getByText('₹250.00')).toBeInTheDocument();
    expect(api.balance).toHaveBeenCalledOnce();
  });

  it('lists recent earnings from the first page', async () => {
    renderBroker(<BrokerHomePage />);
    expect(await screen.findByText('MARGIN')).toBeInTheDocument();
    expect(api.earnings).toHaveBeenCalledWith(0, 5);
  });

  it('shows unread notices only and marks one read', async () => {
    api.readNotice.mockResolvedValue(null);
    renderBroker(<BrokerHomePage />);
    expect(await screen.findByText('New plan launched')).toBeInTheDocument();
    expect(screen.queryByText('Old news')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }));
    await waitFor(() => expect(api.readNotice).toHaveBeenCalledWith('n1'));
  });

  it('shows a child broker its own cuts and the sell rights it really holds, read only', async () => {
    renderBroker(<BrokerHomePage />);
    expect(await screen.findByText('Margin cut 30%')).toBeInTheDocument();
    expect(screen.getByText('Payment cut 20%')).toBeInTheDocument();
    expect(screen.getByText('Training cut 10%')).toBeInTheDocument();
    expect(await screen.findByText('Pro plan')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    // The worked example comes from the API, not from the page.
    expect(screen.getByText('₹2,400.00')).toBeInTheDocument();
    expect(screen.getByText('₹5,599.00')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /save/i })).not.toBeInTheDocument();
  });

  it('shows a top-level broker its pool rule instead of cuts', async () => {
    api.myRules.mockResolvedValue({
      brokerId: 'b1',
      poolRule: { marginPct: 40, paymentBonusPct: 5, trainingBonusPct: 2 },
      commissionRule: null,
      sellRights: [],
      effectiveSellRights: [],
      updatedAt: null,
    });
    renderBroker(<BrokerHomePage />);
    expect(await screen.findByText('Margin 40%')).toBeInTheDocument();
    expect(screen.queryByText(/Margin cut/)).not.toBeInTheDocument();
    expect(screen.getByText('No sell rights set yet.')).toBeInTheDocument();
  });
});
