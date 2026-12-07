// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EmailInput } from './EmailInput';

afterEach(cleanup);

function Harness({
  onValue,
  initial = '',
}: {
  onValue: (value: string) => void;
  initial?: string;
}) {
  const [value, setValue] = useState(initial);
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
    fireEvent.paste(input);
    fireEvent.change(input, { target: { value: 'A@B.COM' } });
    expect(input.value).toBe('a@b.com');
    expect(onValue).toHaveBeenLastCalledWith('a@b.com');
  });

  it('keeps the caret in place when a capital typed mid-text is lowercased', () => {
    render(<Harness onValue={vi.fn()} initial="ab@x.com" />);
    const input = screen.getByLabelText('Email') as HTMLInputElement;
    // The user types "C" after "ab": the browser has written the value and moved the caret.
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setValue?.call(input, 'abC@x.com');
    input.setSelectionRange(3, 3);
    fireEvent.change(input);
    expect(input.value).toBe('abc@x.com');
    expect(input.selectionStart).toBe(3);
    expect(input.selectionEnd).toBe(3);
  });

  it('shows the hint and sets the email attributes', () => {
    render(<Harness onValue={vi.fn()} />);
    const input = screen.getByLabelText('Email');
    const hint = screen.getByText('Emails are always lowercase.');
    expect(hint).toBeTruthy();
    expect(input.getAttribute('aria-describedby')).toContain(hint.id);
    expect(input.getAttribute('type')).toBe('text');
    expect(input.getAttribute('autocapitalize')).toBe('none');
    expect(input.getAttribute('autocorrect')).toBe('off');
    expect(input.getAttribute('spellcheck')).toBe('false');
    expect(input.getAttribute('inputmode')).toBe('email');
  });
});
