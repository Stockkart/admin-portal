import { useState } from 'react';
import { Alert, FormField, Select, Stack, Text } from '@inventory-platform/ui-kit';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { errorText } from '../forms/brokerAdminForms';
import type { PoolRule } from '../model/types';
import { usePoolPreviewQuery } from '../queries/hooks';
import type { PlanOption } from './SellRightsEditor';

const Line = ({ label, value }: { label: string; value: number | null }) => (
  <Stack direction="row" gap="md">
    <Text color="secondary">{label}</Text>
    <Text weight="semibold">{formatRupees(value ?? 0)}</Text>
  </Stack>
);

/**
 * A worked example under the pool rule form: what one sale of the picked plan would put in the pool.
 * Every figure comes from the API; {@code rule} is the form's parsed percentages, or the reason they
 * did not parse.
 */
export function PoolPreview({ plans, rule }: { plans: PlanOption[]; rule: PoolRule | string }) {
  const [pick, setPick] = useState('');
  const planCode = plans.some((p) => p.code === pick) ? pick : plans[0]?.code ?? '';
  const parsed = typeof rule === 'string' ? null : rule;
  const preview = usePoolPreviewQuery(planCode, parsed);
  if (plans.length === 0) return null;

  return (
    <Stack gap="sm">
      <Text weight="semibold">Example</Text>
      <FormField label="Example plan" htmlFor="pool-preview-plan">
        <Select
          id="pool-preview-plan"
          value={planCode}
          options={plans.map((p) => ({ value: p.code, label: p.name }))}
          onChange={(e) => setPick(e.target.value)}
        />
      </FormField>
      {!parsed ? (
        <Text color="secondary">Enter valid percentages to see an example.</Text>
      ) : preview.error ? (
        <Alert variant="danger">{errorText(preview.error)}</Alert>
      ) : preview.data?.message ? (
        <Text color="secondary">{preview.data.message}</Text>
      ) : preview.data ? (
        <Stack gap="xs">
          <Text color="secondary">
            If a shop pays the plan price below (GST included), the broker pool is worked out on the
            amounts before GST:
          </Text>
          <Line label="Shop pays" value={preview.data.shopPays} />
          <Line
            label={`Margin (${parsed.marginPct}% of what is above the base price)`}
            value={preview.data.margin}
          />
          <Line
            label={`Payment bonus (${parsed.paymentBonusPct}% of the base price)`}
            value={preview.data.payment}
          />
          <Line
            label={`Training bonus (${parsed.trainingBonusPct}% of the base price, held until training is signed off)`}
            value={preview.data.training}
          />
          <Line label="Total pool" value={preview.data.total} />
          <Text variant="caption" color="secondary">
            The pool is then shared up the broker chain by each parent&apos;s cuts.
          </Text>
        </Stack>
      ) : null}
    </Stack>
  );
}
