import { useState } from 'react';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CenteredLoader,
  Inline,
  PageHeader,
  PaginationBar,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { formatDateTime } from '../../broker-admin/forms/brokerAdminForms';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { brokerErrorMessage } from '../forms/brokerForms';
import { partLabel } from '../model/partLabel';
import { useBrokerEarningsQuery } from '../queries/hooks';

const PAGE_SIZE = 20;

export function BrokerEarningsPage() {
  const [page, setPage] = useState(0);
  const query = useBrokerEarningsQuery(page, PAGE_SIZE);
  const rows = query.data ?? [];

  return (
    <Stack gap="md" width="full" maxWidth="lg" mx="auto">
      <PageHeader title="Earnings" description="Each row is one part of an order you earned on." />
      {query.isError ? <Alert variant="danger">{brokerErrorMessage(query.error)}</Alert> : null}
      {query.isLoading ? <CenteredLoader /> : null}
      {query.data && rows.length === 0 ? <Text color="secondary">No earnings yet.</Text> : null}
      {rows.map((row) => (
        <Card key={row.rowId}>
          <CardBody>
            <Inline justify="between" align="center" gap="sm" flexWrap>
              <Stack gap="none">
                <Text weight="semibold">{partLabel(row.part)}</Text>
                <Text variant="caption" color="secondary">
                  Order {row.orderId} · {formatDateTime(row.createdAt)}
                </Text>
              </Stack>
              <Inline gap="sm" align="center">
                <Badge variant="neutral">{row.status}</Badge>
                <Text weight="semibold">{formatRupees(row.amount)}</Text>
              </Inline>
            </Inline>
          </CardBody>
        </Card>
      ))}
      <PaginationBar
        page={page}
        onPageChange={setPage}
        disabled={query.isFetching}
        nextDisabled={rows.length < PAGE_SIZE}
      />
    </Stack>
  );
}
