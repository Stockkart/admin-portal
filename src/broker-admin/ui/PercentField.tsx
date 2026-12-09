import { FormField, Input } from '@inventory-platform/ui-kit';

/** A 0 to 100 percentage input. The value stays text until submit so a half-typed number is not rewritten. */
export function PercentField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const id = `pct-${label.replace(/\W+/g, '-')}`;
  return (
    <FormField label={label} htmlFor={id}>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        max={100}
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    </FormField>
  );
}
