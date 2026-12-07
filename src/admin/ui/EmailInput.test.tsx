// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EmailInput } from './EmailInput';

afterEach(cleanup);

function Harness({ onValue }: { onValue: (value: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <EmailInput
      id="e"
      aria-label="Email"
      value={value}
      onChange={(next) => {
        setValue(next);
        onValue(next);
      }}
    />
  );
}

describe('EmailInput', () => {
  it('lowercases what is typed, in the field and in onChange', () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);
    const input = screen.getByLabelText('Email') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Ab@X.COM' } });
    expect(input.value).toBe('ab@x.com');
    expect(onValue).toHaveBeenLastCalledWith('ab@x.com');
  });

  it('lowercases pasted text', () => {
    const onValue = vi.fn();
    render(<Harness onValue={onValue} />);
    const input = screen.getByLabelText('Email') as HTMLInputElement;
    fireEvent.paste(input, { clipboardData: { getData: () => 'PASTED@Shop.IN' } });
    fireEvent.change(input, { target: { value: 'PASTED@Shop.IN' } });
    expect(input.value).toBe('pasted@shop.in');
  });

  it('shows the hint and sets the email attributes', () => {
    render(<Harness onValue={vi.fn()} />);
    const input = screen.getByLabelText('Email');
    const hint = screen.getByText('Emails are always lowercase.');
    expect(hint).toBeTruthy();
    expect(input.getAttribute('aria-describedby')).toContain(hint.id);
    expect(input.getAttribute('type')).toBe('email');
    expect(input.getAttribute('autocapitalize')).toBe('none');
    expect(input.getAttribute('autocorrect')).toBe('off');
    expect(input.getAttribute('spellcheck')).toBe('false');
    expect(input.getAttribute('inputmode')).toBe('email');
  });
});
