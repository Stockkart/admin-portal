import { useId, type ChangeEvent, type ComponentProps } from 'react';
import { Input, Stack, Text } from '@inventory-platform/ui-kit';

export const EMAIL_HINT = 'Emails are always lowercase.';

export interface EmailInputProps extends Omit<ComponentProps<typeof Input>, 'onChange' | 'value'> {
  value: string;
  /** Called with the lowercased text (whitespace is kept: trim on submit). */
  onChange: (value: string) => void;
}

/**
 * The email field of the admin portal. Emails are always lowercase, so what is typed or pasted is
 * lowercased at once (the caret stays where it was) and the hint says why capitals do not stay.
 */
export function EmailInput({
  value,
  onChange,
  'aria-describedby': describedBy,
  ...rest
}: EmailInputProps) {
  const hintId = useId();

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const lower = input.value.toLowerCase();
    if (lower !== input.value) {
      const { selectionStart, selectionEnd } = input;
      input.value = lower;
      // Writing the value sends the caret to the end; put it back.
      if (selectionStart !== null && selectionEnd !== null) {
        input.setSelectionRange(selectionStart, selectionEnd);
      }
    }
    onChange(lower);
  };

  return (
    <Stack gap="xs">
      <Input
        type="email"
        inputMode="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        {...rest}
        value={value}
        onChange={handleChange}
        aria-describedby={[describedBy, hintId].filter(Boolean).join(' ')}
      />
      <Text id={hintId} variant="micro" color="secondary">
        {EMAIL_HINT}
      </Text>
    </Stack>
  );
}
