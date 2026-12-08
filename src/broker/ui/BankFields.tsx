import { FormField, Input, Stack } from '@inventory-platform/ui-kit';
import type { BankForm } from '../forms/brokerForms';

/** The four bank inputs shared by the KYC form and the bank-change form. */
export function BankFields<T extends BankForm>({
  form,
  onChange,
  disabled,
}: {
  form: T;
  onChange: (next: T) => void;
  disabled?: boolean;
}) {
  const field = (key: keyof BankForm, label: string, extra: { inputMode?: 'numeric' } = {}) => (
    <FormField label={label} htmlFor={`bank-${key}`} required>
      <Input
        id={`bank-${key}`}
        value={form[key]}
        onChange={(e) => onChange({ ...form, [key]: e.target.value })}
        disabled={disabled}
        autoComplete="off"
        {...extra}
      />
    </FormField>
  );
  return (
    <Stack gap="md">
      {field('holder', 'Account holder name')}
      {field('bank', 'Bank name')}
      {field('account', 'Account number', { inputMode: 'numeric' })}
      {field('ifsc', 'IFSC')}
    </Stack>
  );
}
