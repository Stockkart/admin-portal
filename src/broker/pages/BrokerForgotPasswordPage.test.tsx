// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderBroker } from '../testing/renderBroker';
import { BrokerForgotPasswordPage } from './BrokerForgotPasswordPage';

const forgotPassword = vi.fn();
vi.mock('../api/broker.api', () => ({
  brokerApi: { forgotPassword: (e: string) => forgotPassword(e) },
  onBrokerUnauthorized: () => () => undefined,
}));
afterEach(() => {
  cleanup();
  forgotPassword.mockReset();
});

describe('BrokerForgotPasswordPage', () => {
  it('asks for an email', async () => {
    renderBroker(<BrokerForgotPasswordPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Send reset link' }));
    expect(screen.getByText('Enter your email address.')).toBeInTheDocument();
    expect(forgotPassword).not.toHaveBeenCalled();
  });

  it('posts the email and shows a neutral confirmation', async () => {
    forgotPassword.mockResolvedValue(null);
    renderBroker(<BrokerForgotPasswordPage />);
    fireEvent.change(await screen.findByLabelText(/^Email/), { target: { value: 'b@x.in' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText(/if that email belongs to a broker/i)).toBeInTheDocument();
    expect(forgotPassword).toHaveBeenCalledWith('b@x.in');
  });

  it('forgotPageShowsAskAdminError', async () => {
    forgotPassword.mockRejectedValue(new Error('Ask your admin for a reset link'));
    renderBroker(<BrokerForgotPasswordPage />);
    fireEvent.change(await screen.findByLabelText(/^Email/), { target: { value: 'b@x.in' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText('Ask your admin for a reset link')).toBeInTheDocument();
  });
});
