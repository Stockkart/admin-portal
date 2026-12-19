import { Link } from 'react-router';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  Inline,
  PageHeader,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { useNotify } from '@inventory-platform/session';
import { formatDateTime } from '../../broker-admin/forms/brokerAdminForms';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { brokerErrorMessage } from '../forms/brokerForms';
import { BROKER_PATHS } from '../session/brokerGuard';
import {
  useBrokerBalanceQuery,
  useBrokerMeQuery,
  useBrokerWithdrawalsQuery,
  useRequestWithdrawalMutation,
} from '../queries/hooks';

const KYC_FIRST = 'Complete your KYC before withdrawing.';

/** Why applying is not possible right now, or null. The server still has the final say and its message is shown. */
function blockedReason(
  blocked: boolean,
  kycSubmitted: boolean,
  hasOpen: boolean,
  available: number,
): string | null {
  if (!kycSubmitted) return KYC_FIRST;
  if (blocked) return 'Withdrawals are blocked on your account. Contact support.';
  if (hasOpen) return 'You already have a request waiting.';
  if (!(available > 0)) return 'Nothing available to withdraw yet.';
  return null;
}

export function BrokerWithdrawalsPage() {
  const me = useBrokerMeQuery(true).data;
  const balance = useBrokerBalanceQuery();
  const history = useBrokerWithdrawalsQuery();
  const apply = useRequestWithdrawalMutation();

  if (!me || balance.isLoading || history.isLoading) return <CenteredLoader />;
  const rows = history.data ?? [];
  const reason = blockedReason(
    me.withdrawalsBlocked,
    Boolean(me.kyc?.submittedAt),
    rows.some((w) => w.status === 'OPEN'),
    balance.data?.available ?? 0,
  );

  return (
    <Stack gap="md" width="full" maxWidth="lg" mx="auto">
      <PageHeader
        title="Withdrawals"
        description="Requests are paid to your approved bank account, after TDS."
      />
      {balance.isError ? <Alert variant="danger">{brokerErrorMessage(balance.error)}</Alert> : null}
      {apply.error ? <Alert variant="danger">{brokerErrorMessage(apply.error)}</Alert> : null}
      <Card>
        <CardBody>
          <Stack gap="md">
            <Stack gap="none">
              <Text variant="caption" color="secondary">
                Available to withdraw
              </Text>
              <Text variant="title">{formatRupees(balance.data?.available ?? 0)}</Text>
            </Stack>
            {reason === KYC_FIRST ? (
              <Alert variant="warning">
                {reason} <Link to={BROKER_PATHS.profile}>Submit KYC</Link>
              </Alert>
            ) : reason ? (
              <Text color="secondary">{reason}</Text>
            ) : null}
            <Inline>
              <Button
                variant="solid"
                disabled={reason !== null || apply.isPending}
                loading={apply.isPending}
                onClick={() =>
                  apply.mutate(undefined, {
                    onSuccess: () => useNotify.success('Withdrawal requested.'),
                  })
                }
              >
                Apply to withdraw
              </Button>
            </Inline>
          </Stack>
        </CardBody>
      </Card>
      {rows.length === 0 ? <Text color="secondary">No withdrawals yet.</Text> : null}
      {rows.map((w) => (
        <Card key={w.id}>
          <CardBody>
            <Stack gap="xs">
              <Inline justify="between" align="center" gap="sm" flexWrap>
                <Text weight="semibold">{formatRupees(w.amount)}</Text>
                <Badge
                  variant={
                    w.status === 'PAID' ? 'success' : w.status === 'OPEN' ? 'warning' : 'danger'
                  }
                >
                  {w.status}
                </Badge>
              </Inline>
              <Text variant="caption" color="secondary">
                Requested {formatDateTime(w.requestedAt)}
                {w.decidedAt ? ` · decided ${formatDateTime(w.decidedAt)}` : ''}
              </Text>
              <Inline gap="lg" flexWrap>
                <Stack gap="none">
                  <Text variant="caption" color="secondary">
                    TDS ({w.tdsPercent}%)
                  </Text>
                  <Text>{formatRupees(w.tdsAmount)}</Text>
                </Stack>
                <Stack gap="none">
                  <Text variant="caption" color="secondary">
                    Net payable
                  </Text>
                  <Text>{formatRupees(w.netPayable)}</Text>
                </Stack>
                {w.utr ? (
                  <Stack gap="none">
                    <Text variant="caption" color="secondary">
                      UTR
                    </Text>
                    <Text>{w.utr}</Text>
                  </Stack>
                ) : null}
              </Inline>
              {w.rejectReason ? <Alert variant="warning">{w.rejectReason}</Alert> : null}
            </Stack>
          </CardBody>
        </Card>
      ))}
    </Stack>
  );
}
