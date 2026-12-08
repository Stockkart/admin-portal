// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrokerResponse } from '../model/types';
import { location, renderBroker } from '../testing/renderBroker';
import { BrokerLoginPage } from './BrokerLoginPage';

const login = vi.fn();
vi.mock('../api/broker.api', () => ({
  brokerApi: { login: (b: unknown) => login(b) },
  onBrokerUnauthorized: () => () => undefined,
}));

const broker = (status: BrokerResponse['status']) => ({ id: 'b1', status } as BrokerResponse);

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  login.mockReset();
});

async function fill(email: string, password: string) {
  fireEvent.change(await screen.findByLabelText(/^Email/), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('BrokerLoginPage', () => {
  it('asks for email and password before calling the API', async () => {
    renderBroker(<BrokerLoginPage />, '/broker/login');
    await fill('', '');
    expect(screen.getByText('Enter your email and password.')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('signs in and sends an approved broker home, storing only the broker token', async () => {
    login.mockResolvedValue({ token: 'tok', expiresAt: 'x', broker: broker('APPROVED') });
    renderBroker(<BrokerLoginPage />, '/broker/login');
    await fill('B@X.in', 'secret-pass');
    await waitFor(() => expect(location.path).toBe('/broker'));
    expect(login).toHaveBeenCalledWith({ email: 'b@x.in', password: 'secret-pass' });
    expect(localStorage.getItem('stockkart.broker.token')).toBe('tok');
  });

  it('sends a pending broker to the profile page', async () => {
    login.mockResolvedValue({ token: 'tok', expiresAt: 'x', broker: broker('PENDING') });
    renderBroker(<BrokerLoginPage />, '/broker/login');
    await fill('b@x.in', 'secret-pass');
    await waitFor(() => expect(location.path).toBe('/broker/profile'));
  });

  it('shows the API error text', async () => {
    login.mockRejectedValue(new Error('Invalid email or password'));
    renderBroker(<BrokerLoginPage />, '/broker/login');
    await fill('b@x.in', 'nope');
    expect(await screen.findByText('Invalid email or password')).toBeInTheDocument();
  });
});
