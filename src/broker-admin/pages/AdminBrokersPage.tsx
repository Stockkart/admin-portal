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
import { useBrokersQuery, useInviteBrokerMutation } from '../queries/hooks';
import { InviteBrokerModal } from '../ui/InviteBrokerModal';

const FILTER_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...BROKER_STATUSES.map((s) => ({ value: s, label: brokerStatusBadge(s).label })),
];

export function AdminBrokersPage() {
  const [status, setStatus] = useState<BrokerStatus | ''>('');
  const [inviting, setInviting] = useState(false);
  const query = useBrokersQuery(status);
  const invite = useInviteBrokerMutation();
  const rows = query.data ?? [];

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
            </Inline>
            {query.isError ? (
              <Alert variant="danger">{errorText(query.error, 'Could not load brokers.')}</Alert>
            ) : null}
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Broker</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Reason</TableHeaderCell>
                  <TableHeaderCell>KYC submitted</TableHeaderCell>
                  <TableHeaderCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {query.isLoading ? (
                  <TableLoadingRow colSpan={5} />
                ) : rows.length === 0 ? (
                  <TableEmptyRow colSpan={5} message="No brokers match." />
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
                        <TableCell>
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </TableCell>
                        <TableCell>{orDash(b.statusReason)}</TableCell>
                        <TableCell>
                          {b.kyc?.submittedAt ? formatDateTime(b.kyc.submittedAt) : '—'}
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
