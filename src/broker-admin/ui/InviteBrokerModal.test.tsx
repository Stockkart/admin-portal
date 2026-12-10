// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BrokerResponse } from '../model/types';
import { broker } from '../testing/fixtures';
import { renderAdmin } from '../testing/renderAdmin';
import { InviteBrokerModal } from './InviteBrokerModal';

afterEach(cleanup);

const open = (response: BrokerResponse) => {
  const onClose = vi.fn();
  const invite = {
    isPending: false,
    error: null,
    mutate: vi.fn((_b: unknown, o: { onSuccess: (r: BrokerResponse) => void }) =>
      o.onSuccess(response),
    ),
  };
  renderAdmin(<InviteBrokerModal invite={invite} onClose={onClose} />, '/brokers', '/brokers');
  fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Dev' } });
  fireEvent.change(screen.getByLabelText(/^Phone/), { target: { value: '9822222222' } });
  fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'dev@x.in' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send invite' }));
  return onClose;
};

describe('InviteBrokerModal', () => {
  it('inviteModalShowsLinkWhenReturned', async () => {
    const onClose = open(broker({ inviteLink: 'https://x.in/accept?token=abc' }));
    expect(await screen.findByLabelText('Link')).toHaveValue('https://x.in/accept?token=abc');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('inviteModalClosesNormallyWithoutLink', () => {
    const onClose = open(broker());
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByLabelText('Link')).toBeNull();
  });
});
