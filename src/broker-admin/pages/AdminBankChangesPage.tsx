import { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  Inline,
  PageHeader,
  ReasonDialog,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { errorText, formatDateTime } from '../forms/brokerAdminForms';
import type { BrokerBankChangeResponse } from '../model/types';
import {
  useApproveBankChangeMutation,
  useBankChangesQuery,
  useRejectBankChangeMutation,
} from '../queries/hooks';

const bank = (
  holder: string | null,
  name: string | null,
  account: string | null,
  ifsc: string | null,
) => [holder, name, account, ifsc].filter(Boolean).join(', ') || '—';

function ChangeCard({
  change,
  busy,
  onApprove,
  onReject,
}: {
  change: BrokerBankChangeResponse;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <Card>
      <CardBody>
        <Stack gap="sm">
          <Text weight="semibold">{change.brokerName}</Text>
          <Text variant="caption" color="secondary">
            Requested {formatDateTime(change.requestedAt)}
          </Text>
          <Text>
            Current:{' '}
            {bank(
              change.currentHolderName,
              change.currentBankName,
              change.currentAccountMasked,
              change.currentIfsc,
            )}
          </Text>
          <Text>
            Requested: {bank(change.holderName, change.bankName, change.accountMasked, change.ifsc)}
          </Text>
          <Inline gap="sm">
            <Button variant="solid" disabled={busy} onClick={onApprove}>
              Approve
            </Button>
            <Button variant="outline" disabled={busy} onClick={onReject}>
              Reject
            </Button>
          </Inline>
        </Stack>
      </CardBody>
    </Card>
  );
}

/** Bank detail changes brokers asked for. Withdrawals keep using the old account until approved. */
export function AdminBankChangesPage() {
  const query = useBankChangesQuery();
  const approve = useApproveBankChangeMutation();
  const reject = useRejectBankChangeMutation();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = approve.isPending || reject.isPending;

  return (
    <Stack gap="md" width="full" maxWidth="lg" mx="auto">
      <PageHeader title="Broker bank changes" description="Account numbers are masked here." />
      {query.isLoading ? <CenteredLoader /> : null}
      {query.isError ? (
        <Alert variant="danger">{errorText(query.error, 'Could not load changes.')}</Alert>
      ) : null}
      {error ? <Alert variant="danger">{error}</Alert> : null}
      {query.data && query.data.length === 0 ? (
        <Text color="secondary">No pending changes.</Text>
      ) : null}
      {query.data?.map((c) => (
        <ChangeCard
          key={c.id}
          change={c}
          busy={busy}
          onApprove={() => {
            setError(null);
            approve.mutate(c.id, { onError: (e) => setError(errorText(e)) });
          }}
          onReject={() => setRejecting(c.id)}
        />
      ))}
      <ReasonDialog
        open={rejecting !== null}
        title="Reject bank change"
        confirmLabel="Reject change"
        confirmVariant="danger"
        busy={reject.isPending}
        error={reject.error ? errorText(reject.error) : null}
        onClose={() => {
          reject.reset();
          setRejecting(null);
        }}
        onConfirm={(reason) =>
          rejecting &&
          reject.mutate({ id: rejecting, reason }, { onSuccess: () => setRejecting(null) })
        }
      />
    </Stack>
  );
}
