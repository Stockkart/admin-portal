// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { broker } from '../testing/fixtures';
import { renderAdmin } from '../testing/renderAdmin';
import { MoveBrokerDialog } from './MoveBrokerDialog';

const api = vi.hoisted(() => ({ list: vi.fn(), previewMove: vi.fn(), move: vi.fn() }));
vi.mock('../api/brokerAdmin.api', () => ({ brokerAdminApi: api }));
afterEach(() => {
  cleanup();
  Object.values(api).forEach((f) => f.mockReset());
});

async function open() {
  api.list.mockResolvedValue([
    broker({ id: 'p1', name: 'Parent One' }),
    broker({ id: 'b1', name: 'Asha' }),
  ]);
  renderAdmin(<MoveBrokerDialog brokerId="b1" brokerName="Asha" onClose={() => undefined} />);
  fireEvent.click(await screen.findByLabelText('New parent'));
  fireEvent.click(await screen.findByRole('option', { name: 'Parent One' }));
  fireEvent.change(screen.getByLabelText('Margin cut %'), { target: { value: '20' } });
  fireEvent.change(screen.getByLabelText('Payment cut %'), { target: { value: '10' } });
  fireEvent.change(screen.getByLabelText('Training cut %'), { target: { value: '10' } });
  fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: 'Re-org' } });
}

const request = {
  newParentBrokerId: 'p1',
  commissionRule: { marginCut: 20, paymentCut: 10, trainingCut: 10 },
  poolRule: null,
  reason: 'Re-org',
};

describe('MoveBrokerDialog', () => {
  it('cannot confirm before a preview, and never lists the broker itself as a parent', async () => {
    await open();
    expect(screen.queryByRole('button', { name: 'Confirm move' })).toBeNull();
    fireEvent.click(screen.getByLabelText('New parent'));
    expect(screen.queryByRole('option', { name: 'Asha' })).toBeNull();
  });

  it('previews first, lists narrowed rights, then confirms the same request', async () => {
    api.previewMove.mockResolvedValue({
      brokersMoved: 3,
      narrowedRights: [{ brokerId: 'c1', planCode: 'PRO', oldMax: 20, newMax: 10, removed: false }],
    });
    api.move.mockResolvedValue(broker());
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Preview move' }));
    expect(await screen.findByText('3 brokers move with Asha.')).toBeInTheDocument();
    expect(screen.getByText(/PRO: 20% → 10%/)).toBeInTheDocument();
    expect(api.previewMove).toHaveBeenCalledWith('b1', request);
    expect(api.move).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm move' }));
    await waitFor(() => expect(api.move).toHaveBeenCalledWith('b1', request));
  });

  it('shows the API message when the preview is refused', async () => {
    api.previewMove.mockRejectedValue(new Error('Cannot move under own descendant'));
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Preview move' }));
    expect(await screen.findByText('Cannot move under own descendant')).toBeInTheDocument();
  });

  it('drops the preview when an input changes', async () => {
    api.previewMove.mockResolvedValue({ brokersMoved: 1, narrowedRights: [] });
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Preview move' }));
    await screen.findByRole('button', { name: 'Confirm move' });
    fireEvent.change(screen.getByLabelText('Margin cut %'), { target: { value: '25' } });
    expect(screen.queryByRole('button', { name: 'Confirm move' })).toBeNull();
  });
});
