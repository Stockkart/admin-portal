import { useState } from 'react';
import { Copy } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  FormField,
  IconButton,
  Inline,
  Input,
  PageHeader,
  Select,
  Stack,
  Text,
  useDebouncedValue,
} from '@inventory-platform/ui-kit';
import { useNotify } from '@inventory-platform/session';
import { endOfDayIst, startOfDayIst } from '../../plan-admin/admin/dates';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { brokerErrorMessage } from '../forms/brokerForms';
import type { BrokerVoucherPreviewRequest, BrokerVoucherResponse } from '../model/types';
import {
  useBrokerRulesQuery,
  useBrokerVoucherPreviewQuery,
  useBrokerVouchersQuery,
  useCreateBrokerVoucherMutation,
  useSetBrokerVoucherActiveMutation,
} from '../queries/hooks';

const TYPES = [
  { value: 'PERCENT_OFF', label: 'Percent off' },
  { value: 'FLAT_OFF', label: 'Flat rupees off' },
];

function CopyButton({ code }: { code: string }) {
  return (
    <IconButton
      size="sm"
      label={`Copy ${code}`}
      onClick={() => {
        void navigator.clipboard.writeText(code).then(() => useNotify.success('Code copied.'));
      }}
    >
      <Copy size={14} />
    </IconButton>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap="none">
      <Text variant="caption" color="secondary">
        {label}
      </Text>
      <Text weight="semibold">{value}</Text>
    </Stack>
  );
}

function NewVoucherCard({ onDone }: { onDone: (v: BrokerVoucherResponse) => void }) {
  const rules = useBrokerRulesQuery(null);
  const create = useCreateBrokerVoucherMutation();
  const plans = rules.data?.effectiveSellRights ?? [];
  const [form, setForm] = useState({
    planCode: '',
    type: 'PERCENT_OFF',
    value: '',
    maxRedemptions: '',
    validFrom: '',
    validTo: '',
    note: '',
  });
  const planCode =
    plans.find((p) => p.planCode === form.planCode)?.planCode ?? plans[0]?.planCode ?? '';
  const value = Number(form.value);
  const ready = planCode !== '' && form.value.trim() !== '' && Number.isFinite(value) && value > 0;
  const key = ready ? `${planCode}|${form.type}|${form.value}` : '';
  const settled = useDebouncedValue(key, 350);
  const request: BrokerVoucherPreviewRequest | null =
    ready && settled === key ? { planCode, type: form.type, value } : null;
  const preview = useBrokerVoucherPreviewQuery(request);
  const p = request ? preview.data : undefined;
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });

  const submit = () =>
    create.mutate(
      {
        planCode,
        type: form.type,
        value,
        maxRedemptions: form.maxRedemptions.trim() ? Number(form.maxRedemptions) : null,
        validFrom: form.validFrom ? startOfDayIst(form.validFrom) : null,
        validTo: form.validTo ? endOfDayIst(form.validTo) : null,
        note: form.note.trim() || null,
      },
      { onSuccess: onDone },
    );

  return (
    <Card>
      <CardBody>
        <Stack gap="md">
          <Text weight="semibold">New voucher</Text>
          {create.error ? <Alert variant="danger">{brokerErrorMessage(create.error)}</Alert> : null}
          {rules.isLoading ? <CenteredLoader /> : null}
          {rules.data && plans.length === 0 ? (
            <Alert variant="info">You have no sell rights yet, so you cannot make vouchers.</Alert>
          ) : null}
          <FormField label="Plan" htmlFor="voucher-plan">
            <Select
              id="voucher-plan"
              value={planCode}
              options={plans.map((r) => ({ value: r.planCode, label: r.planCode }))}
              onChange={(e) => set({ planCode: e.target.value })}
              disabled={create.isPending}
            />
          </FormField>
          <FormField label="Discount type" htmlFor="voucher-type">
            <Select
              id="voucher-type"
              value={form.type}
              options={TYPES}
              onChange={(e) => set({ type: e.target.value })}
              disabled={create.isPending}
            />
          </FormField>
          <FormField label="Discount value" htmlFor="voucher-value" required>
            <Input
              id="voucher-value"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={form.value}
              onChange={(e) => set({ value: e.target.value })}
              disabled={create.isPending}
            />
          </FormField>
          {preview.error ? (
            <Alert variant="danger">{brokerErrorMessage(preview.error)}</Alert>
          ) : null}
          {p ? (
            <Stack gap="sm">
              <Inline gap="lg" flexWrap>
                <Figure label="Plan price" value={formatRupees(p.price)} />
                <Figure label="Discount" value={formatRupees(p.discount)} />
                <Figure label="Price after discount" value={formatRupees(p.priceAfter)} />
                <Figure
                  label="Your limit (% of the room above base price)"
                  value={`${p.maxDiscountPercent}%`}
                />
                <Figure label="That is up to" value={formatRupees(p.maxDiscountAmount)} />
              </Inline>
              <Inline gap="sm" align="center">
                <Badge variant={p.withinRights ? 'success' : 'danger'}>
                  {p.withinRights ? 'Within your rights' : 'Above your rights'}
                </Badge>
                {p.message ? <Text>{p.message}</Text> : null}
              </Inline>
            </Stack>
          ) : null}
          <FormField label="Maximum uses" htmlFor="voucher-max" hint="Leave empty for no limit.">
            <Input
              id="voucher-max"
              type="number"
              min={1}
              value={form.maxRedemptions}
              onChange={(e) => set({ maxRedemptions: e.target.value })}
              disabled={create.isPending}
            />
          </FormField>
          <Inline gap="md" flexWrap>
            <FormField label="Valid from" htmlFor="voucher-from">
              <Input
                id="voucher-from"
                type="date"
                value={form.validFrom}
                onChange={(e) => set({ validFrom: e.target.value })}
              />
            </FormField>
            <FormField label="Valid until" htmlFor="voucher-to">
              <Input
                id="voucher-to"
                type="date"
                value={form.validTo}
                onChange={(e) => set({ validTo: e.target.value })}
              />
            </FormField>
          </Inline>
          <FormField label="Note" htmlFor="voucher-note">
            <Input
              id="voucher-note"
              value={form.note}
              onChange={(e) => set({ note: e.target.value })}
            />
          </FormField>
          <Button
            variant="solid"
            loading={create.isPending}
            disabled={create.isPending || !p || !p.withinRights}
            onClick={submit}
          >
            Create voucher
          </Button>
        </Stack>
      </CardBody>
    </Card>
  );
}

export function BrokerVouchersPage() {
  const vouchers = useBrokerVouchersQuery();
  const setActive = useSetBrokerVoucherActiveMutation();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<BrokerVoucherResponse | null>(null);

  return (
    <Stack gap="md" width="full" maxWidth="lg" mx="auto">
      <PageHeader
        title="Vouchers"
        description="Discount codes you can hand to shops. The server checks each one against your sell rights."
        actions={
          <Button
            variant="solid"
            onClick={() => {
              setCreated(null);
              setCreating(true);
            }}
          >
            New voucher
          </Button>
        }
      />
      {created ? (
        <Alert variant="success">
          <Inline gap="sm" align="center">
            <Text>Voucher created:</Text>
            <Text weight="semibold">{created.code}</Text>
            <CopyButton code={created.code} />
          </Inline>
        </Alert>
      ) : null}
      {creating && !created ? (
        <NewVoucherCard
          onDone={(v) => {
            setCreated(v);
            setCreating(false);
          }}
        />
      ) : null}
      {setActive.error ? (
        <Alert variant="danger">{brokerErrorMessage(setActive.error)}</Alert>
      ) : null}
      {vouchers.isLoading ? <CenteredLoader /> : null}
      {vouchers.isError ? (
        <Alert variant="danger">{brokerErrorMessage(vouchers.error)}</Alert>
      ) : null}
      {vouchers.data && vouchers.data.length === 0 ? (
        <Text color="secondary">No vouchers yet.</Text>
      ) : null}
      {vouchers.data?.map((v) => (
        <Card key={v.id}>
          <CardBody>
            <Inline justify="between" align="center" gap="sm" flexWrap>
              <Stack gap="xs">
                <Inline gap="sm" align="center">
                  <Text weight="semibold">{v.code}</Text>
                  <CopyButton code={v.code} />
                  <Badge variant={v.active ? 'success' : 'neutral'}>
                    {v.active ? 'Active' : 'Off'}
                  </Badge>
                </Inline>
                <Text variant="caption" color="secondary">
                  {v.planName} ·{' '}
                  {v.type === 'PERCENT_OFF' ? `${v.value}% off` : `${formatRupees(v.value)} off`}
                </Text>
                <Text variant="caption" color="secondary">
                  Used {v.redemptionCount}
                  {v.maxRedemptions ? ` of ${v.maxRedemptions}` : ''}
                </Text>
              </Stack>
              <Button
                size="sm"
                variant="outline"
                aria-label={`${v.active ? 'Deactivate' : 'Activate'} ${v.code}`}
                disabled={setActive.isPending}
                onClick={() => setActive.mutate({ id: v.id, active: !v.active })}
              >
                {v.active ? 'Deactivate' : 'Activate'}
              </Button>
            </Inline>
          </CardBody>
        </Card>
      ))}
    </Stack>
  );
}
