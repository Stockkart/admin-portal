import { useId, useLayoutEffect, useRef, type ChangeEvent, type ComponentProps } from 'react';
import { Input, Stack, Text } from '@inventory-platform/ui-kit';

export const EMAIL_HINT = 'Emails are always lowercase.';

export interface EmailInputProps
  extends Omit<ComponentProps<typeof Input>, 'onChange' | 'value' | 'ref' | 'type'> {
  value: string;
  /** Called with the lowercased text (whitespace is kept: trim on submit). */
  onChange: (value: string) => void;
}

/**
 * The email field of the admin portal. Emails are always lowercase, so what is typed or pasted is
 * lowercased at once and the hint says why capitals do not stay. It is a text input with the email
 * keyboard (`inputMode`) rather than `type="email"`, because browsers hide the caret position of an
 * email input, and the caret must be put back after a mid-text edit. The server validates the
 * address. Text typed through an IME is left alone until the composition ends.
 */
export function EmailInput({
  value,
  onChange,
  'aria-describedby': describedBy,
  ...rest
}: EmailInputProps) {
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<{ start: number; end: number } | null>(null);

  // React rewrites the value after a lowercased edit, which sends the caret to the end.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (caret.current && input) input.setSelectionRange(caret.current.start, caret.current.end);
    caret.current = null;
  });

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    if ((event.nativeEvent as InputEvent).isComposing) {
      onChange(input.value);
      return;
    }
    const lower = input.value.toLowerCase();
    if (lower !== input.value && input.selectionStart !== null && input.selectionEnd !== null) {
      caret.current = { start: input.selectionStart, end: input.selectionEnd };
    }
    onChange(lower);
  };

  return (
    <Stack gap="xs">
      <Input
        type="text"
        inputMode="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        {...rest}
        ref={inputRef}
        value={value}
        onChange={handleChange}
        onCompositionEnd={(event) => {
          onChange(event.currentTarget.value.toLowerCase());
          rest.onCompositionEnd?.(event);
        }}
        aria-describedby={[describedBy, hintId].filter(Boolean).join(' ')}
      />
      <Text id={hintId} variant="micro" color="secondary">
        {EMAIL_HINT}
      </Text>
    </Stack>
  );
}
