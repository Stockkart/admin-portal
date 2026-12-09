import { FormField, Input, Stack } from '@inventory-platform/ui-kit';
import type { BankForm } from '../forms/brokerForms';

/** The four bank inputs shared by the KYC form and the change form; `keepBlank` marks the account number as optional. */
export function BankFields<T extends BankForm>({
  form,
  onChange,
  disabled,
  keepBlank,
}: {
  form: T;
  onChange: (next: T) => void;
  disabled?: boolean;
  keepBlank?: boolean;
}) {
  const field = (
    key: keyof BankForm,
    label: string,
    extra: { inputMode?: 'numeric'; secret?: boolean } = {},
  ) => (
    <FormField label={label} htmlFor={`bank-${key}`} required={!(keepBlank && extra.secret)}>
      <Input
        id={`bank-${key}`}
        value={form[key]}
        onChange={(e) => onChange({ ...form, [key]: e.target.value })}
        disabled={disabled}
        autoComplete="off"
        placeholder={keepBlank && extra.secret ? 'leave empty to keep' : undefined}
        inputMode={extra.inputMode}
      />
    </FormField>
  );
  return (
    <Stack gap="md">
      {field('holder', 'Account holder name')}
      {field('bank', 'Bank name')}
      {field('account', 'Account number', { inputMode: 'numeric', secret: true })}
      {field('ifsc', 'IFSC')}
    </Stack>
  );
}
