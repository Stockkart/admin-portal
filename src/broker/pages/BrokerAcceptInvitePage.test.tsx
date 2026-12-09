// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrokerResponse } from '../model/types';
import { location, renderBroker } from '../testing/renderBroker';
import { BrokerAcceptInvitePage } from './BrokerAcceptInvitePage';

const acceptInvite = vi.fn();
vi.mock('../api/broker.api', () => ({
  brokerApi: { acceptInvite: (b: unknown) => acceptInvite(b) },
  onBrokerUnauthorized: () => () => undefined,
}));

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  acceptInvite.mockReset();
});

function submit(password: string, again: string) {
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  fireEvent.change(screen.getByLabelText('Repeat password'), { target: { value: again } });
  fireEvent.click(screen.getByRole('button', { name: 'Set password and continue' }));
}

describe('BrokerAcceptInvitePage', () => {
  it('sends the token from the link with the new password and signs the broker in', async () => {
    acceptInvite.mockResolvedValue({
      token: 'tok',
      expiresAt: 'x',
      broker: { id: 'b1', status: 'PENDING' } as BrokerResponse,
    });
    renderBroker(<BrokerAcceptInvitePage />, '/broker/accept-invite?token=abc');
    await screen.findByLabelText('Password');
    submit('long-enough-1', 'long-enough-1');
    await waitFor(() => expect(location.path).toBe('/broker/profile'));
    expect(acceptInvite).toHaveBeenCalledWith({ token: 'abc', password: 'long-enough-1' });
    expect(localStorage.getItem('stockkart.broker.token')).toBe('tok');
  });

  it('blocks when the two passwords differ', async () => {
    renderBroker(<BrokerAcceptInvitePage />, '/broker/accept-invite?token=abc');
    await screen.findByLabelText('Password');
    submit('long-enough-1', 'different-2');
    expect(screen.getByText('The passwords do not match.')).toBeInTheDocument();
    expect(acceptInvite).not.toHaveBeenCalled();
  });

  it('shows one generic message when the link has no token', async () => {
    renderBroker(<BrokerAcceptInvitePage />, '/broker/accept-invite');
    await screen.findByLabelText('Password');
    submit('long-enough-1', 'long-enough-1');
    expect(screen.getByText(/invite link is not valid/i)).toBeInTheDocument();
    expect(acceptInvite).not.toHaveBeenCalled();
  });

  it('shows the API message when the token is refused', async () => {
    acceptInvite.mockRejectedValue(new Error('This invite link is not valid or has expired.'));
    renderBroker(<BrokerAcceptInvitePage />, '/broker/accept-invite?token=bad');
    await screen.findByLabelText('Password');
    submit('long-enough-1', 'long-enough-1');
    expect(
      await screen.findByText('This invite link is not valid or has expired.'),
    ).toBeInTheDocument();
  });
});
