import { useState } from 'react';
import { Alert, Button, Inline, Stack } from '@inventory-platform/ui-kit';
import { toCommissionRule, toText } from '../forms/ruleForms';
import type { CommissionRule } from '../model/types';
import { PercentField } from './PercentField';

export function CommissionRuleForm({
  initial,
  onSubmit,
  busy,
  error,
}: {
  initial: CommissionRule | null;
  onSubmit: (rule: CommissionRule) => void;
  busy?: boolean;
  error?: string | null;
}) {
  const [text, setText] = useState({
    marginCut: toText(initial?.marginCut),
    paymentCut: toText(initial?.paymentCut),
    trainingCut: toText(initial?.trainingCut),
  });
  const [formError, setFormError] = useState<string | null>(null);
  const set = (key: keyof typeof text) => (value: string) => setText({ ...text, [key]: value });

  const submit = () => {
    const rule = toCommissionRule(text);
    setFormError(typeof rule === 'string' ? rule : null);
    if (typeof rule !== 'string') onSubmit(rule);
  };

  return (
    <Stack gap="md">
      {formError ?? error ? <Alert variant="danger">{formError ?? error}</Alert> : null}
      <Inline gap="md" flexWrap align="end">
        <PercentField
          label="Margin cut %"
          value={text.marginCut}
          onChange={set('marginCut')}
          disabled={busy}
        />
        <PercentField
          label="Payment cut %"
          value={text.paymentCut}
          onChange={set('paymentCut')}
          disabled={busy}
        />
        <PercentField
          label="Training cut %"
          value={text.trainingCut}
          onChange={set('trainingCut')}
          disabled={busy}
        />
        <Button variant="solid" loading={busy} disabled={busy} onClick={submit}>
          Save commission rule
        </Button>
      </Inline>
    </Stack>
  );
}
