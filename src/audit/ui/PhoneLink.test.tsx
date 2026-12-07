// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PhoneLink } from './PhoneLink';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PhoneLink', () => {
  it('copyWritesPhoneAndDoesNotBubble', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const onRowClick = vi.fn();
    render(
      <div onClick={onRowClick}>
        <PhoneLink phone="9800000012" role="shop" />
      </div>,
    );
    expect(screen.getByText('9800000012').closest('a')).toHaveAttribute('href', 'tel:9800000012');
    fireEvent.click(screen.getByRole('button', { name: 'Copy phone' }));
    expect(writeText).toHaveBeenCalledWith('9800000012');
    // jsdom cannot follow tel: links; stop the default so it stays quiet.
    document.addEventListener('click', (event) => event.preventDefault(), { once: true });
    fireEvent.click(screen.getByText('9800000012'));
    expect(onRowClick).not.toHaveBeenCalled();
  });
});
