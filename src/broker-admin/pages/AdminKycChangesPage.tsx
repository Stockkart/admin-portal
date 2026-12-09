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
import { KycChangeTable } from '../../broker/ui/KycChangeTable';
import { errorText, formatDateTime } from '../forms/brokerAdminForms';
import type { KycChangeResponse } from '../model/types';
import {
  useApproveKycChangeMutation,
  useKycChangesQuery,
  useRejectKycChangeMutation,
} from '../queries/hooks';

function ChangeCard({
  change,
  busy,
  onApprove,
  onReject,
}: {
  change: KycChangeResponse;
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
          <KycChangeTable change={change} />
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

/** KYC and bank changes brokers asked for. Everything stays as it is until an admin approves. */
export function AdminKycChangesPage() {
  const query = useKycChangesQuery();
  const approve = useApproveKycChangeMutation();
  const reject = useRejectKycChangeMutation();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = approve.isPending || reject.isPending;

  return (
    <Stack gap="md" width="full" maxWidth="lg" mx="auto">
      <PageHeader
        title="Broker KYC changes"
        description="Aadhaar and account numbers are masked here."
      />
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
        title="Reject KYC change"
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
