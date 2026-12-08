// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { me } from '../testing/fixtures';
import { renderBroker } from '../testing/renderBroker';
import { BrokerAwaitingApprovalPage } from './BrokerAwaitingApprovalPage';

const meCall = vi.fn();
vi.mock('../api/broker.api', () => ({
  brokerApi: { me: () => meCall() },
  onBrokerUnauthorized: () => () => undefined,
}));
beforeEach(() => localStorage.setItem('stockkart.broker.token', 't'));
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('BrokerAwaitingApprovalPage', () => {
  it('tells a pending broker approval is awaited', async () => {
    meCall.mockResolvedValue(me({ status: 'PENDING' }));
    renderBroker(<BrokerAwaitingApprovalPage />);
    expect(await screen.findByText(/waiting for approval/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Profile and KYC/ })).toBeInTheDocument();
  });

  it('shows the reason a broker was rejected', async () => {
    meCall.mockResolvedValue(me({ status: 'REJECTED', statusReason: 'Aadhaar unreadable' }));
    renderBroker(<BrokerAwaitingApprovalPage />);
    expect(await screen.findByText('Aadhaar unreadable')).toBeInTheDocument();
  });
});
