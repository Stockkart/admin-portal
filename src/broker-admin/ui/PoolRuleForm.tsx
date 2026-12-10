import { useState } from 'react';
import { Alert, Button, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import { toPoolRule, toText } from '../forms/ruleForms';
import type { PoolRule } from '../model/types';
import { PercentField } from './PercentField';
import { PoolPreview } from './PoolPreview';
import type { PlanOption } from './SellRightsEditor';

export function PoolRuleForm({
  initial,
  plans = [],
  onSubmit,
  busy,
  error,
}: {
  initial: PoolRule | null;
  /** Plans offered in the worked example; none hides it. */
  plans?: PlanOption[];
  onSubmit: (rule: PoolRule) => void;
  busy?: boolean;
  error?: string | null;
}) {
  const [text, setText] = useState({
    marginPct: toText(initial?.marginPct),
    paymentBonusPct: toText(initial?.paymentBonusPct),
    trainingBonusPct: toText(initial?.trainingBonusPct),
  });
  const [formError, setFormError] = useState<string | null>(null);
  const set = (key: keyof typeof text) => (value: string) => setText({ ...text, [key]: value });

  const submit = () => {
    const rule = toPoolRule(text);
    setFormError(typeof rule === 'string' ? rule : null);
    if (typeof rule !== 'string') onSubmit(rule);
  };

  return (
    <Stack gap="md">
      {formError ?? error ? <Alert variant="danger">{formError ?? error}</Alert> : null}
      <Text variant="caption" color="secondary">
        Pool = (sale price − base price) × Margin + base price × Payment bonus + base price ×
        Training bonus, before GST. Payment bonus and Training bonus together cannot be more than
        100%.
      </Text>
      <Inline gap="md" flexWrap align="end">
        <PercentField
          label="Margin %"
          value={text.marginPct}
          onChange={set('marginPct')}
          disabled={busy}
        />
        <PercentField
          label="Payment bonus %"
          value={text.paymentBonusPct}
          onChange={set('paymentBonusPct')}
          disabled={busy}
        />
        <PercentField
          label="Training bonus %"
          value={text.trainingBonusPct}
          onChange={set('trainingBonusPct')}
          disabled={busy}
        />
        <Button variant="solid" loading={busy} disabled={busy} onClick={submit}>
          Save pool rule
        </Button>
      </Inline>
      {plans.length > 0 ? <PoolPreview plans={plans} rule={toPoolRule(text)} /> : null}
    </Stack>
  );
}
