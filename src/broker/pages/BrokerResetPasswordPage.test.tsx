// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { location, renderBroker } from '../testing/renderBroker';
import { BrokerResetPasswordPage } from './BrokerResetPasswordPage';

const resetPassword = vi.fn();
vi.mock('../api/broker.api', () => ({
  brokerApi: { resetPassword: (b: unknown) => resetPassword(b) },
  onBrokerUnauthorized: () => () => undefined,
}));
afterEach(() => {
  cleanup();
  resetPassword.mockReset();
});

function submit(a: string, b: string) {
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: a } });
  fireEvent.change(screen.getByLabelText('Repeat new password'), { target: { value: b } });
  fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
}

describe('BrokerResetPasswordPage', () => {
  it('sends the link token and returns to sign-in', async () => {
    resetPassword.mockResolvedValue(null);
    renderBroker(<BrokerResetPasswordPage />, '/broker/reset-password?token=t1');
    await screen.findByLabelText('New password');
    submit('long-enough-1', 'long-enough-1');
    await waitFor(() => expect(location.path).toBe('/broker/login'));
    expect(resetPassword).toHaveBeenCalledWith({ token: 't1', newPassword: 'long-enough-1' });
  });

  it('blocks mismatched passwords', async () => {
    renderBroker(<BrokerResetPasswordPage />, '/broker/reset-password?token=t1');
    await screen.findByLabelText('New password');
    submit('long-enough-1', 'nope');
    expect(screen.getByText('The passwords do not match.')).toBeInTheDocument();
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it('shows the API error text', async () => {
    resetPassword.mockRejectedValue(new Error('Reset link expired'));
    renderBroker(<BrokerResetPasswordPage />, '/broker/reset-password?token=t1');
    await screen.findByLabelText('New password');
    submit('long-enough-1', 'long-enough-1');
    expect(await screen.findByText('Reset link expired')).toBeInTheDocument();
  });
});
