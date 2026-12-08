import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  FormField,
  Inline,
  Input,
  Modal,
  PageHeader,
  ReasonDialog,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TableLoadingRow,
  TableRow,
  Text,
} from '@inventory-platform/ui-kit';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { errorText, formatDateTime, orDash } from '../forms/brokerAdminForms';
import type { BrokerWithdrawalResponse } from '../model/types';
import {
  useBrokerWithdrawalsAdminQuery,
  usePayWithdrawalMutation,
  useRejectWithdrawalMutation,
} from '../queries/hooks';

const FILTERS = [
  { value: 'OPEN', label: 'Open' },
  { value: 'PAID', label: 'Paid' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: '', label: 'All' },
];

function PayDialog({
  withdrawal,
  onClose,
}: {
  withdrawal: BrokerWithdrawalResponse;
  onClose: () => void;
}) {
  const pay = usePayWithdrawalMutation();
  const [utr, setUtr] = useState('');
  const [note, setNote] = useState('');
  return (
    <Modal open onClose={pay.isPending ? undefined : onClose} size="md">
      <Modal.Header
        title={`Pay ${withdrawal.brokerName}`}
        onClose={pay.isPending ? undefined : onClose}
      />
      <Modal.Body>
        <Stack gap="md">
          {pay.error ? <Alert variant="danger">{errorText(pay.error)}</Alert> : null}
          <Text>
            Send {formatRupees(withdrawal.netPayable)} to{' '}
            {withdrawal.bankSnapshot?.holderName ?? '—'},{' '}
            {withdrawal.bankSnapshot?.accountMasked ?? '—'}, then enter the bank's UTR.
          </Text>
          <FormField label="UTR" htmlFor="pay-utr" required>
            <Input
              id="pay-utr"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              disabled={pay.isPending}
            />
          </FormField>
          <FormField label="Note" htmlFor="pay-note">
            <Input
              id="pay-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={pay.isPending}
            />
          </FormField>
        </Stack>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline" onClick={onClose} disabled={pay.isPending}>
          Cancel
        </Button>
        <Button
          variant="solid"
          loading={pay.isPending}
          disabled={pay.isPending || utr.trim() === ''}
          onClick={() =>
            pay.mutate(
              { id: withdrawal.id, body: { utr: utr.trim(), note: note.trim() } },
              { onSuccess: onClose },
            )
          }
        >
          Mark as paid
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export function AdminBrokerWithdrawalsPage() {
  const [status, setStatus] = useState('OPEN');
  const query = useBrokerWithdrawalsAdminQuery(status);
  const reject = useRejectWithdrawalMutation();
  const [paying, setPaying] = useState<BrokerWithdrawalResponse | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const rows = query.data ?? [];
  const busy = reject.isPending;

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Broker withdrawals"
        description="Pay out requests by bank transfer, then record the UTR. TDS and the net amount come from the server."
      />
      <Card>
        <CardBody>
          <Stack gap="md">
            <Inline>
              <FormField label="Status" htmlFor="withdrawal-status">
                <Select
                  id="withdrawal-status"
                  value={status}
                  options={FILTERS}
                  onChange={(e) => setStatus(e.target.value)}
                />
              </FormField>
            </Inline>
            {query.isError ? (
              <Alert variant="danger">
                {errorText(query.error, 'Could not load withdrawals.')}
              </Alert>
            ) : null}
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Broker</TableHeaderCell>
                  <TableHeaderCell>Requested</TableHeaderCell>
                  <TableHeaderCell>Amount</TableHeaderCell>
                  <TableHeaderCell>TDS</TableHeaderCell>
                  <TableHeaderCell>Net payable</TableHeaderCell>
                  <TableHeaderCell>Bank</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {query.isLoading ? (
                  <TableLoadingRow colSpan={8} />
                ) : rows.length === 0 ? (
                  <TableEmptyRow colSpan={8} message="No withdrawals." />
                ) : (
                  rows.map((w) => (
                    <TableRow key={w.id}>
                      <TableCell>{w.brokerName}</TableCell>
                      <TableCell>{formatDateTime(w.requestedAt)}</TableCell>
                      <TableCell>{formatRupees(w.amount)}</TableCell>
                      <TableCell>
                        {formatRupees(w.tdsAmount)} ({w.tdsPercent}%)
                      </TableCell>
                      <TableCell>{formatRupees(w.netPayable)}</TableCell>
                      <TableCell>
                        {w.bankSnapshot
                          ? `${w.bankSnapshot.holderName}, ${w.bankSnapshot.bankName}, ${w.bankSnapshot.accountMasked}, ${w.bankSnapshot.ifsc}`
                          : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            w.status === 'PAID'
                              ? 'success'
                              : w.status === 'OPEN'
                              ? 'warning'
                              : 'danger'
                          }
                        >
                          {w.status}
                        </Badge>
                        {w.utr ? <Text variant="caption">UTR {w.utr}</Text> : null}
                        {w.rejectReason ? (
                          <Text variant="caption">{orDash(w.rejectReason)}</Text>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        {w.status === 'OPEN' ? (
                          <Inline gap="sm">
                            <Button
                              size="sm"
                              variant="solid"
                              disabled={busy}
                              onClick={() => setPaying(w)}
                            >
                              Pay
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => setRejecting(w.id)}
                            >
                              Reject
                            </Button>
                          </Inline>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Stack>
        </CardBody>
      </Card>
      {paying ? <PayDialog withdrawal={paying} onClose={() => setPaying(null)} /> : null}
      <ReasonDialog
        open={rejecting !== null}
        title="Reject withdrawal"
        confirmLabel="Reject request"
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
