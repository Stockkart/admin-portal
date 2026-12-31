import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  Inline,
  ReasonDialog,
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
import { partLabel } from '../../broker/model/partLabel';
import { errorText, formatDateTime } from '../forms/brokerAdminForms';
import type { PendingOrder } from '../model/types';

interface Decision<V> {
  mutate: (vars: V, options: { onSuccess?: () => void; onError?: (e: unknown) => void }) => void;
  isPending: boolean;
}

/** Orders waiting for an admin decision: one card each, with the ledger rows the decision moves. */
export function OrderQueue({
  orders,
  loading,
  loadError,
  approveLabel,
  approve,
  forfeit,
}: {
  orders: PendingOrder[] | undefined;
  loading: boolean;
  loadError: unknown;
  approveLabel: string;
  approve: Decision<{ orderId: string; reason?: string }>;
  forfeit: Decision<{ orderId: string; reason: string }>;
}) {
  const [forfeiting, setForfeiting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const busy = approve.isPending || forfeit.isPending;

  if (loading) return <CenteredLoader />;
  return (
    <Stack gap="md">
      {loadError ? (
        <Alert variant="danger">{errorText(loadError, 'Could not load the queue.')}</Alert>
      ) : null}
      {error ? <Alert variant="danger">{error}</Alert> : null}
      {orders && orders.length === 0 ? <Text color="secondary">Nothing is waiting.</Text> : null}
      {orders?.map((order) => (
        <Card key={order.orderId}>
          <CardBody>
            <Stack gap="sm">
              <Inline justify="between" align="center" flexWrap gap="sm">
                <Stack gap="none">
                  <Text weight="semibold">Order {order.orderId}</Text>
                  <Text variant="caption" color="secondary">
                    Shop {order.shopId} · {formatDateTime(order.createdAt)}
                  </Text>
                </Stack>
                <Text weight="semibold">{formatRupees(order.totalAmount)}</Text>
              </Inline>
              {order.rows.length > 0 ? (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Broker</TableHeaderCell>
                      <TableHeaderCell>Part</TableHeaderCell>
                      <TableHeaderCell>Amount</TableHeaderCell>
                      <TableHeaderCell>State</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {order.rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>{row.brokerId}</TableCell>
                        <TableCell>{partLabel(row.part)}</TableCell>
                        <TableCell>{formatRupees(row.amount)}</TableCell>
                        <TableCell>
                          <Badge variant="neutral">{row.state}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : null}
              <Inline gap="sm">
                <Button
                  variant="solid"
                  disabled={busy}
                  loading={approve.isPending}
                  onClick={() => {
                    setError(null);
                    approve.mutate(
                      { orderId: order.orderId, reason: undefined },
                      { onError: (e) => setError(errorText(e)) },
                    );
                  }}
                >
                  {approveLabel}
                </Button>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setDialogError(null);
                    setForfeiting(order.orderId);
                  }}
                >
                  Forfeit
                </Button>
              </Inline>
            </Stack>
          </CardBody>
        </Card>
      ))}
      <ReasonDialog
        open={forfeiting !== null}
        title="Forfeit order"
        message="The held broker earnings for this order are cancelled."
        confirmLabel="Forfeit order"
        confirmVariant="danger"
        busy={forfeit.isPending}
        error={dialogError}
        onClose={() => setForfeiting(null)}
        onConfirm={(reason) =>
          forfeiting &&
          forfeit.mutate(
            { orderId: forfeiting, reason },
            { onSuccess: () => setForfeiting(null), onError: (e) => setDialogError(errorText(e)) },
          )
        }
      />
    </Stack>
  );
}
