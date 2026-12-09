import { useState } from 'react';
import {
  Alert,
  Button,
  FormField,
  Modal,
  Select,
  Stack,
  Text,
  Textarea,
} from '@inventory-platform/ui-kit';
import { errorText } from '../forms/brokerAdminForms';
import { toCommissionRule, toPoolRule } from '../forms/ruleForms';
import type { MovePreview, MoveRequest } from '../model/types';
import { useBrokersQuery, useMoveBrokerMutation, usePreviewMoveMutation } from '../queries/hooks';
import { PercentField } from './PercentField';

const EMPTY = { margin: '', payment: '', training: '' };

/**
 * Moves a broker (and everyone under them) to another parent. Nothing is saved until the admin has
 * seen the preview of narrowed sell rights and pressed Confirm; changing any input drops the preview.
 */
export function MoveBrokerDialog({
  brokerId,
  brokerName,
  onClose,
}: {
  brokerId: string;
  brokerName: string;
  onClose: () => void;
}) {
  const brokers = useBrokersQuery('APPROVED');
  const previewMove = usePreviewMoveMutation();
  const move = useMoveBrokerMutation();
  const [parent, setParent] = useState('');
  const [values, setValues] = useState(EMPTY);
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState<{ request: MoveRequest; result: MovePreview } | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);

  const edit =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPreview(null);
      setFormError(null);
      previewMove.reset();
    };
  const topLevel = parent === '';
  const options = [
    { value: '', label: 'Top-level (no parent)' },
    ...(brokers.data ?? [])
      .filter((b) => b.id !== brokerId)
      .map((b) => ({ value: b.id, label: b.name })),
  ];
  const busy = previewMove.isPending || move.isPending;

  const buildRequest = (): MoveRequest | string => {
    if (!reason.trim()) return 'Give a reason for the move.';
    if (topLevel) {
      const poolRule = toPoolRule({
        marginPct: values.margin,
        paymentBonusPct: values.payment,
        trainingBonusPct: values.training,
      });
      if (typeof poolRule === 'string') return poolRule;
      return { newParentBrokerId: null, commissionRule: null, poolRule, reason: reason.trim() };
    }
    const commissionRule = toCommissionRule({
      marginCut: values.margin,
      paymentCut: values.payment,
      trainingCut: values.training,
    });
    if (typeof commissionRule === 'string') return commissionRule;
    return { newParentBrokerId: parent, commissionRule, poolRule: null, reason: reason.trim() };
  };

  const runPreview = () => {
    const request = buildRequest();
    if (typeof request === 'string') return setFormError(request);
    setFormError(null);
    previewMove.mutate(
      { id: brokerId, body: request },
      { onSuccess: (result) => setPreview({ request, result }) },
    );
  };

  const error =
    formError ??
    [previewMove.error, move.error].filter(Boolean).map((e) => errorText(e))[0] ??
    null;
  const labels = topLevel
    ? ['Margin %', 'Payment bonus %', 'Training bonus %']
    : ['Margin cut %', 'Payment cut %', 'Training cut %'];

  return (
    <Modal open onClose={busy ? undefined : onClose} size="lg">
      <Modal.Header title={`Move ${brokerName}`} onClose={busy ? undefined : onClose} />
      <Modal.Body>
        <Stack gap="md">
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <FormField label="New parent" htmlFor="move-parent">
            <Select
              id="move-parent"
              value={parent}
              options={options}
              onChange={(e) => edit(setParent)(e.target.value)}
              disabled={busy}
            />
          </FormField>
          <Text variant="caption" color="secondary">
            {topLevel
              ? 'As a top-level broker they need their own pool.'
              : 'The new parent passes these cuts down to them.'}
          </Text>
          <PercentField
            label={labels[0]}
            value={values.margin}
            onChange={(v) => edit(setValues)({ ...values, margin: v })}
            disabled={busy}
          />
          <PercentField
            label={labels[1]}
            value={values.payment}
            onChange={(v) => edit(setValues)({ ...values, payment: v })}
            disabled={busy}
          />
          <PercentField
            label={labels[2]}
            value={values.training}
            onChange={(v) => edit(setValues)({ ...values, training: v })}
            disabled={busy}
          />
          <FormField label="Reason" htmlFor="move-reason" required hint="Kept in the audit log.">
            <Textarea
              id="move-reason"
              rows={2}
              value={reason}
              onChange={(e) => edit(setReason)(e.target.value)}
              disabled={busy}
            />
          </FormField>
          {preview ? (
            <Alert variant="info">
              <Stack gap="xs">
                <Text weight="semibold">
                  {preview.result.brokersMoved === 1
                    ? `1 broker moves with ${brokerName}.`
                    : `${preview.result.brokersMoved} brokers move with ${brokerName}.`}
                </Text>
                {preview.result.narrowedRights.length === 0 ? (
                  <Text>No sell rights change.</Text>
                ) : (
                  preview.result.narrowedRights.map((n) => (
                    <Text key={`${n.brokerId}-${n.planCode}`}>
                      {n.removed
                        ? `Broker ${n.brokerId} · ${n.planCode}: right removed (was ${n.oldMax}%)`
                        : `Broker ${n.brokerId} · ${n.planCode}: ${n.oldMax}% → ${n.newMax}%`}
                    </Text>
                  ))
                )}
              </Stack>
            </Alert>
          ) : null}
        </Stack>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        {preview ? (
          <Button
            variant="solid"
            loading={move.isPending}
            disabled={busy}
            onClick={() =>
              move.mutate({ id: brokerId, body: preview.request }, { onSuccess: onClose })
            }
          >
            Confirm move
          </Button>
        ) : (
          <Button
            variant="solid"
            loading={previewMove.isPending}
            disabled={busy}
            onClick={runPreview}
          >
            Preview move
          </Button>
        )}
      </Modal.Footer>
    </Modal>
  );
}
