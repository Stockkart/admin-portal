// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PendingOrder } from '../model/types';
import { renderAdmin } from '../testing/renderAdmin';
import { AdminBrokerTrainingPage } from './AdminBrokerTrainingPage';

const api = vi.hoisted(() => ({
  training: vi.fn(),
  confirmTraining: vi.fn(),
  forfeitTraining: vi.fn(),
}));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});

const order: PendingOrder = {
  orderId: 'o9',
  shopId: 's2',
  createdAt: '2026-12-01T10:00:00Z',
  totalAmount: 300,
  rows: [],
};

describe('AdminBrokerTrainingPage', () => {
  it('confirms training for an order', async () => {
    api.training.mockResolvedValue([order]);
    api.confirmTraining.mockResolvedValue({});
    renderAdmin(<AdminBrokerTrainingPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm training' }));
    await waitFor(() => expect(api.confirmTraining).toHaveBeenCalledWith('o9', undefined));
  });

  it('forfeits with a reason', async () => {
    api.training.mockResolvedValue([order]);
    api.forfeitTraining.mockResolvedValue({});
    renderAdmin(<AdminBrokerTrainingPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Forfeit' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Reason/), { target: { value: 'No training' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Forfeit order' }));
    await waitFor(() => expect(api.forfeitTraining).toHaveBeenCalledWith('o9', 'No training'));
  });

  it('says so when nothing is waiting', async () => {
    api.training.mockResolvedValue([]);
    renderAdmin(<AdminBrokerTrainingPage />);
    expect(await screen.findByText('Nothing is waiting.')).toBeInTheDocument();
  });
});
