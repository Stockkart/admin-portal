import { useState } from 'react';
import {
  Alert,
  FormField,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Text,
} from '@inventory-platform/ui-kit';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { errorText } from '../forms/brokerAdminForms';
import type { PoolPreviewResponse, PoolRule } from '../model/types';
import { usePoolPreviewQuery } from '../queries/hooks';
import type { PlanOption } from './SellRightsEditor';

function Step({
  label,
  how,
  amount,
  strong,
}: {
  label: string;
  how: string;
  amount: number | null;
  strong?: boolean;
}) {
  const weight = strong ? 'semibold' : undefined;
  return (
    <TableRow>
      <TableCell>
        <Text weight={weight ?? 'semibold'}>{label}</Text>
      </TableCell>
      <TableCell>
        <Text color="secondary">{how}</Text>
      </TableCell>
      <TableCell align="right">
        <Text weight={weight}>{formatRupees(amount ?? 0)}</Text>
      </TableCell>
    </TableRow>
  );
}

function Working({ data, rule }: { data: PoolPreviewResponse; rule: PoolRule }) {
  const base = formatRupees(data.baseExGst ?? 0);
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Step</TableHeaderCell>
          <TableHeaderCell>Working</TableHeaderCell>
          <TableHeaderCell align="right">Amount</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <Step label="Shop pays" how="Plan price, GST included" amount={data.shopPays} />
        <Step
          label="Before GST"
          how={`At ${data.gstRatePercent ?? 0}% GST`}
          amount={data.saleExGst}
        />
        <Step label="Plan base price" how="Before GST" amount={data.baseExGst} />
        <Step label="Above base price" how="Before GST, never below 0" amount={data.aboveBase} />
        <Step
          label="Margin"
          how={`${rule.marginPct}% of ${formatRupees(data.aboveBase ?? 0)}`}
          amount={data.margin}
        />
        <Step
          label="Payment bonus"
          how={`${rule.paymentBonusPct}% of ${base}`}
          amount={data.payment}
        />
        <Step
          label="Training bonus"
          how={`${rule.trainingBonusPct}% of ${base}, held until training is signed off`}
          amount={data.training}
        />
        <Step label="Total pool" how="Margin + payment + training" amount={data.total} strong />
      </TableBody>
    </Table>
  );
}

/**
 * A worked example under the pool rule form: what one sale of the picked plan would put in the pool,
 * step by step. Every figure comes from the API; {@code rule} is the form's parsed percentages, or the
 * reason they did not parse.
 */
export function PoolPreview({ plans, rule }: { plans: PlanOption[]; rule: PoolRule | string }) {
  const [pick, setPick] = useState('');
  const planCode = plans.some((p) => p.code === pick) ? pick : plans[0]?.code ?? '';
  const parsed = typeof rule === 'string' ? null : rule;
  const preview = usePoolPreviewQuery(planCode, parsed);
  if (plans.length === 0) return null;

  return (
    <Stack gap="sm">
      <Text weight="semibold">Worked example</Text>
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
        <>
          <Working data={preview.data} rule={parsed} />
          <Text variant="caption" color="secondary">
            The pool is then shared up the broker chain by each parent&apos;s cuts.
          </Text>
        </>
      ) : null}
    </Stack>
  );
}
