// @vitest-environment jsdom
import { cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { me } from '../testing/fixtures';
import { location, renderBroker } from '../testing/renderBroker';
import { BrokerShell } from './BrokerShell';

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

describe('BrokerShell', () => {
  it('sends a pending broker away from vouchers to awaiting-approval, with only two nav items', async () => {
    meCall.mockResolvedValue(me({ status: 'PENDING' }));
    renderBroker(<BrokerShell>content</BrokerShell>, '/broker/vouchers');
    await waitFor(() => expect(location.path).toBe('/broker/awaiting-approval'));
    expect(screen.queryByRole('link', { name: /Vouchers/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /My network/ })).toBeNull();
  });

  it('shows the full menu to an approved broker, and never any admin item', async () => {
    meCall.mockResolvedValue(me({ status: 'APPROVED' }));
    renderBroker(<BrokerShell>content</BrokerShell>, '/broker/vouchers');
    expect(await screen.findByRole('link', { name: /Vouchers/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /My network/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Admins/ })).toBeNull();
    expect(location.path).toBe('/broker/vouchers');
  });

  it('signed-out visitors go to broker sign-in', async () => {
    localStorage.clear();
    renderBroker(<BrokerShell>content</BrokerShell>, '/broker/vouchers');
    await waitFor(() => expect(location.path).toBe('/broker/login'));
  });
});
