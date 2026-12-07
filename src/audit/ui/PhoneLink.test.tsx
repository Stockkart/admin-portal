// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PhoneLink } from './PhoneLink';

const notify = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('@inventory-platform/session', () => ({ useNotify: notify }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  notify.success.mockClear();
  notify.error.mockClear();
});

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, 'clipboard', { value, configurable: true });
}

describe('PhoneLink', () => {
  it('copyWritesPhoneAndDoesNotBubble', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    const onRowClick = vi.fn();
    const { container } = render(
      <div onClick={onRowClick}>
        <PhoneLink phone="9800000012" role="shop" />
      </div>,
    );
    expect(screen.getByText('9800000012').closest('a')).toHaveAttribute('href', 'tel:9800000012');
    fireEvent.click(screen.getByRole('button', { name: 'Copy phone' }));
    expect(writeText).toHaveBeenCalledWith('9800000012');
    await waitFor(() => expect(notify.success).toHaveBeenCalledWith('Copied'));
    // jsdom cannot follow tel: links; swallow the default after React's root listener has run.
    container.addEventListener('click', (event) => event.preventDefault(), { once: true });
    fireEvent.click(screen.getByText('9800000012'));
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('copyRejectionDoesNotThrowAndShowsFailure', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error('denied')) });
    render(<PhoneLink phone="9800000012" role="shop" />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy phone' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Could not copy the phone.'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
    expect(notify.success).not.toHaveBeenCalled();
  });

  it('noClipboardShowsFailureInsteadOfThrowing', async () => {
    setClipboard(undefined);
    render(<PhoneLink phone="9800000012" role="shop" />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy phone' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Could not copy the phone.'));
  });
});
