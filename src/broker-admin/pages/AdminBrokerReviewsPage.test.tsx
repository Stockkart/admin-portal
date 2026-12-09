// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PendingOrder } from '../model/types';
import { renderAdmin } from '../testing/renderAdmin';
import { AdminBrokerReviewsPage } from './AdminBrokerReviewsPage';

const api = vi.hoisted(() => ({
  reviews: vi.fn(),
  approveReview: vi.fn(),
  forfeitReview: vi.fn(),
}));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});

const order: PendingOrder = {
  orderId: 'o1',
  shopId: 's1',
  createdAt: '2026-12-01T10:00:00Z',
  totalAmount: 1180,
  rows: [
    {
      id: 'r1',
      orderId: 'o1',
      shopId: 's1',
      brokerId: 'b1',
      part: 'MARGIN',
      kind: 'CREDIT',
      amount: 590,
      refRowId: null,
      step: null,
      state: 'HELD',
      note: null,
      snapshot: null,
      createdAt: '2026-12-01T10:00:00Z',
      createdByType: 'SYSTEM',
      createdById: null,
    },
  ],
};

describe('AdminBrokerReviewsPage', () => {
  it('shows each held sale with the API total and ledger rows', async () => {
    api.reviews.mockResolvedValue([order]);
    renderAdmin(<AdminBrokerReviewsPage />);
    expect(await screen.findByText('Order o1')).toBeInTheDocument();
    expect(screen.getByText('MARGIN')).toBeInTheDocument();
    expect(screen.getByText('HELD')).toBeInTheDocument();
    expect(screen.getByText('₹1,180.00')).toBeInTheDocument();
  });

  it('approves one order', async () => {
    api.reviews.mockResolvedValue([order]);
    api.approveReview.mockResolvedValue({});
    renderAdmin(<AdminBrokerReviewsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(api.approveReview).toHaveBeenCalledWith('o1', undefined));
  });

  it('forfeits only with a reason', async () => {
    api.reviews.mockResolvedValue([order]);
    api.forfeitReview.mockResolvedValue({});
    renderAdmin(<AdminBrokerReviewsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Forfeit' }));
    const dialog = screen.getByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Forfeit order' });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'Self-sale' } });
    fireEvent.click(confirm);
    await waitFor(() => expect(api.forfeitReview).toHaveBeenCalledWith('o1', 'Self-sale'));
  });

  it('shows the API message when a decision fails', async () => {
    api.reviews.mockResolvedValue([order]);
    api.approveReview.mockRejectedValue(new Error('Order already reviewed'));
    renderAdmin(<AdminBrokerReviewsPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('Order already reviewed')).toBeInTheDocument();
  });
});
