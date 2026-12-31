import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CenteredLoader,
  FormField,
  Inline,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TableRow,
  Text,
} from '@inventory-platform/ui-kit';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { partLabel } from '../../broker/model/partLabel';
import { errorText, formatDateTime, orDash } from '../forms/brokerAdminForms';
import { useBrokerLedgerQuery } from '../queries/hooks';

/** One broker's ledger rows as the API returns them, narrowed by kind here, or by order through the link on each row. */
export function BrokerLedgerPanel({ brokerId }: { brokerId: string }) {
  const [params] = useSearchParams();
  const orderId = params.get('order') ?? undefined;
  const query = useBrokerLedgerQuery(brokerId, orderId);
  const [kind, setKind] = useState('');
  const rows = query.data?.rows ?? [];
  const kinds = [...new Set(rows.map((r) => r.kind))];
  const shown = kind ? rows.filter((r) => r.kind === kind) : rows;

  return (
    <Card>
      <CardBody>
        <Stack gap="sm">
          <Inline justify="between" align="end" flexWrap gap="sm">
            <Text weight="semibold">Money</Text>
            <FormField label="Kind" htmlFor="ledger-kind-filter">
              <Select
                id="ledger-kind-filter"
                value={kind}
                options={[
                  { value: '', label: 'All kinds' },
                  ...kinds.map((k) => ({ value: k, label: k })),
                ]}
                onChange={(e) => setKind(e.target.value)}
              />
            </FormField>
          </Inline>
          {orderId ? (
            <Inline gap="sm" align="center">
              <Text>Rows of order {orderId}</Text>
              <Link to="?">Show all orders</Link>
            </Inline>
          ) : null}
          {query.isError ? (
            <Alert variant="danger">{errorText(query.error, 'Could not load the ledger.')}</Alert>
          ) : null}
          {query.isLoading ? (
            <CenteredLoader />
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>When</TableHeaderCell>
                  <TableHeaderCell>Order</TableHeaderCell>
                  <TableHeaderCell>Part</TableHeaderCell>
                  <TableHeaderCell>Kind</TableHeaderCell>
                  <TableHeaderCell>Amount</TableHeaderCell>
                  <TableHeaderCell>State</TableHeaderCell>
                  <TableHeaderCell>Note</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {shown.length === 0 ? (
                  <TableEmptyRow colSpan={7} message="No ledger rows." />
                ) : (
                  shown.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{formatDateTime(r.createdAt)}</TableCell>
                      <TableCell>
                        <Link to={`?order=${encodeURIComponent(r.orderId)}`}>{r.orderId}</Link>
                      </TableCell>
                      <TableCell>{partLabel(r.part)}</TableCell>
                      <TableCell>{r.kind}</TableCell>
                      <TableCell>{formatRupees(r.amount)}</TableCell>
                      <TableCell>
                        <Badge variant="neutral">{r.state}</Badge>
                      </TableCell>
                      <TableCell>{orDash(r.note)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}
