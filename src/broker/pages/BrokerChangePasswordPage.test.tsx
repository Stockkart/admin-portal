// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrokerResponse } from '../model/types';
import { location, renderBroker } from '../testing/renderBroker';
import { BrokerChangePasswordPage } from './BrokerChangePasswordPage';

const changePassword = vi.fn();
vi.mock('../api/broker.api', () => ({
  brokerApi: {
    me: async () => ({ id: 'b1', email: 'b@x.in', status: 'APPROVED' } as BrokerResponse),
    changePassword: (b: unknown) => changePassword(b),
  },
  onBrokerUnauthorized: () => () => undefined,
}));

beforeEach(() => localStorage.setItem('stockkart.broker.token', 'tok'));
afterEach(() => {
  cleanup();
  localStorage.clear();
  changePassword.mockReset();
});

function submit(current: string, a: string, b: string) {
  fireEvent.change(screen.getByLabelText('Current password'), { target: { value: current } });
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: a } });
  fireEvent.change(screen.getByLabelText('Repeat new password'), { target: { value: b } });
  fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
}

describe('BrokerChangePasswordPage', () => {
  it('changes the password and returns home', async () => {
    changePassword.mockResolvedValue(null);
    renderBroker(<BrokerChangePasswordPage />, '/broker/change-password');
    await screen.findByLabelText('Current password');
    submit('old-password-1', 'new-password-2', 'new-password-2');
    await waitFor(() => expect(location.path).toBe('/broker'));
    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: 'old-password-1',
      newPassword: 'new-password-2',
    });
  });

  it('blocks mismatched passwords and shows the API error', async () => {
    changePassword.mockRejectedValue(new Error('Current password is wrong'));
    renderBroker(<BrokerChangePasswordPage />, '/broker/change-password');
    await screen.findByLabelText('Current password');
    submit('old', 'new-password-2', 'x');
    expect(screen.getByText('The passwords do not match.')).toBeInTheDocument();
    submit('old', 'new-password-2', 'new-password-2');
    expect(await screen.findByText('Current password is wrong')).toBeInTheDocument();
  });
});
