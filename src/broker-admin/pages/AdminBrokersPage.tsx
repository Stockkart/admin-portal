import { useState } from 'react';
import { Link } from 'react-router';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  FormField,
  Inline,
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
import {
  BROKER_STATUSES,
  brokerStatusBadge,
  errorText,
  formatDateTime,
  orDash,
} from '../forms/brokerAdminForms';
import type { BrokerStatus } from '../model/types';
import {
  useApproveBrokerMutation,
  useBrokersQuery,
  useInviteBrokerMutation,
  useReinstateBrokerMutation,
  useRejectBrokerMutation,
  useSuspendBrokerMutation,
  useWithdrawBrokerInviteMutation,
} from '../queries/hooks';
import { InviteBrokerModal } from '../ui/InviteBrokerModal';

const FILTER_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...BROKER_STATUSES.map((s) => ({ value: s, label: brokerStatusBadge(s).label })),
];

type RowAction = 'suspend' | 'reinstate' | 'reject' | 'withdraw';

const DIALOGS: Record<RowAction, { title: string; confirm: string }> = {
  suspend: { title: 'Deactivate broker', confirm: 'Deactivate broker' },
  reinstate: { title: 'Activate broker', confirm: 'Activate broker' },
  reject: { title: 'Reject broker', confirm: 'Reject broker' },
  withdraw: { title: 'Withdraw invite', confirm: 'Withdraw invite' },
};

const levelLabel = (level: number) =>
  level === 0 ? 'Top-level' : level === 1 ? 'Child broker (level 1)' : `Sub-child (level ${level})`;

const LEVEL_OPTIONS = [
  { value: '', label: 'All levels' },
  ...[0, 1, 2, 3].map((l) => ({ value: String(l), label: levelLabel(l) })),
];

export function AdminBrokersPage() {
  const [status, setStatus] = useState<BrokerStatus | ''>('');
  const [level, setLevel] = useState('');
  const [inviting, setInviting] = useState(false);
  const query = useBrokersQuery(status);
  const invite = useInviteBrokerMutation();
  const approve = useApproveBrokerMutation();
  const suspend = useSuspendBrokerMutation();
  const reinstate = useReinstateBrokerMutation();
  const reject = useRejectBrokerMutation();
  const withdraw = useWithdrawBrokerInviteMutation();
  const [target, setTarget] = useState<{ id: string; action: RowAction } | null>(null);
  const writers = { suspend, reinstate, reject, withdraw };
  const active = target ? writers[target.action] : null;
  const rowError = [approve, ...Object.values(writers)].find((m) => m.error)?.error;
  const closeDialog = () => {
    [approve, ...Object.values(writers)].forEach((m) => m.reset());
    setTarget(null);
  };
  const rows = (query.data ?? []).filter((b) => level === '' || b.level === Number(level));

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Brokers"
        description="Invite, approve and manage brokers. Every change is audited."
        actions={
          <Button variant="solid" onClick={() => setInviting(true)}>
            Invite top-level broker
          </Button>
        }
      />
      <Card>
        <CardBody>
          <Stack gap="md">
            <Inline gap="md" align="end">
              <FormField label="Status" htmlFor="broker-status-filter">
                <Select
                  id="broker-status-filter"
                  value={status}
                  options={FILTER_OPTIONS}
                  onChange={(e) => setStatus(e.target.value as BrokerStatus | '')}
                />
              </FormField>
              <FormField label="Level" htmlFor="broker-level-filter">
                <Select
                  id="broker-level-filter"
                  value={level}
                  options={LEVEL_OPTIONS}
                  onChange={(e) => setLevel(e.target.value)}
                />
              </FormField>
            </Inline>
            {rowError && !target ? <Alert variant="danger">{errorText(rowError)}</Alert> : null}
            {query.isError ? (
              <Alert variant="danger">{errorText(query.error, 'Could not load brokers.')}</Alert>
            ) : null}
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Broker</TableHeaderCell>
                  <TableHeaderCell>Level</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Reason</TableHeaderCell>
                  <TableHeaderCell>KYC submitted</TableHeaderCell>
                  <TableHeaderCell>Actions</TableHeaderCell>
                  <TableHeaderCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {query.isLoading ? (
                  <TableLoadingRow colSpan={7} />
                ) : rows.length === 0 ? (
                  <TableEmptyRow colSpan={7} message="No brokers match." />
                ) : (
                  rows.map((b) => {
                    const badge = brokerStatusBadge(b.status);
                    return (
                      <TableRow key={b.id}>
                        <TableCell>
                          <Text weight="semibold">{b.name}</Text>
                          <Text variant="caption" color="secondary">
                            {b.email}
                          </Text>
                        </TableCell>
                        <TableCell>{levelLabel(b.level)}</TableCell>
                        <TableCell>
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </TableCell>
                        <TableCell>{orDash(b.statusReason)}</TableCell>
                        <TableCell>
                          {b.kyc?.submittedAt ? formatDateTime(b.kyc.submittedAt) : '—'}
                        </TableCell>
                        <TableCell>
                          <Inline gap="xs" flexWrap>
                            {b.status === 'APPROVED' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setTarget({ id: b.id, action: 'suspend' })}
                              >
                                Deactivate
                              </Button>
                            ) : null}
                            {b.status === 'SUSPENDED' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setTarget({ id: b.id, action: 'reinstate' })}
                              >
                                Activate
                              </Button>
                            ) : null}
                            {b.status === 'PENDING' ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="solid"
                                  disabled={!b.kyc?.submittedAt || approve.isPending}
                                  onClick={() => approve.mutate(b.id)}
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setTarget({ id: b.id, action: 'reject' })}
                                >
                                  Reject
                                </Button>
                              </>
                            ) : null}
                            {b.status === 'INVITED' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setTarget({ id: b.id, action: 'withdraw' })}
                              >
                                Withdraw invite
                              </Button>
                            ) : null}
                          </Inline>
                        </TableCell>
                        <TableCell>
                          <Link to={`/brokers/${b.id}`}>Open</Link>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Stack>
        </CardBody>
      </Card>
      <ReasonDialog
        open={target !== null}
        title={target ? DIALOGS[target.action].title : ''}
        confirmLabel={target ? DIALOGS[target.action].confirm : ''}
        busy={active?.isPending ?? false}
        error={active?.error ? errorText(active.error) : null}
        onConfirm={(reason) =>
          target && active?.mutate({ id: target.id, reason }, { onSuccess: closeDialog })
        }
        onClose={closeDialog}
      />
      {inviting ? (
        <InviteBrokerModal
          invite={invite}
          onClose={() => {
            invite.reset();
            setInviting(false);
          }}
        />
      ) : null}
    </Stack>
  );
}
