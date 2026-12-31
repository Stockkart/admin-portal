import {
  Alert,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  Inline,
  PageHeader,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { partLabel } from '../model/partLabel';
import { formatDateTime } from '../../broker-admin/forms/brokerAdminForms';
import { brokerErrorMessage } from '../forms/brokerForms';
import {
  useBrokerBalanceQuery,
  useBrokerEarningsQuery,
  useBrokerNoticesQuery,
  useReadNoticeMutation,
} from '../queries/hooks';
import { MyRulesCard } from '../ui/MyRulesCard';

function Bucket({ label, amount }: { label: string; amount: number }) {
  return (
    <Card>
      <CardBody>
        <Stack gap="xs">
          <Text variant="caption" color="secondary">
            {label}
          </Text>
          <Text variant="title">{formatRupees(amount)}</Text>
        </Stack>
      </CardBody>
    </Card>
  );
}

export function BrokerHomePage() {
  const balance = useBrokerBalanceQuery();
  const earnings = useBrokerEarningsQuery(0, 5);
  const notices = useBrokerNoticesQuery();
  const read = useReadNoticeMutation();
  const unread = (notices.data ?? []).filter((n) => n.readAt === null);

  return (
    <Stack gap="md" width="full" maxWidth="lg" mx="auto">
      <PageHeader title="Home" />
      {balance.isError ? <Alert variant="danger">{brokerErrorMessage(balance.error)}</Alert> : null}
      {balance.isLoading ? <CenteredLoader /> : null}
      {balance.data ? (
        <Inline gap="md" flexWrap>
          <Bucket label="Available to withdraw" amount={balance.data.available} />
          <Bucket label="Held for training" amount={balance.data.heldTraining} />
          <Bucket label="Held for review" amount={balance.data.heldReview} />
        </Inline>
      ) : null}
      {unread.length > 0 ? (
        <Card>
          <CardBody>
            <Stack gap="sm">
              <Text weight="semibold">Notices</Text>
              {unread.map((n) => (
                <Inline key={n.id} justify="between" align="center" gap="sm" flexWrap>
                  <Stack gap="none">
                    <Text>{n.text}</Text>
                    <Text variant="caption" color="secondary">
                      {formatDateTime(n.createdAt)}
                    </Text>
                  </Stack>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={read.isPending}
                    onClick={() => read.mutate(n.id)}
                  >
                    Mark as read
                  </Button>
                </Inline>
              ))}
            </Stack>
          </CardBody>
        </Card>
      ) : null}
      <MyRulesCard />
      <Card>
        <CardBody>
          <Stack gap="sm">
            <Text weight="semibold">Recent earnings</Text>
            {earnings.data && earnings.data.length === 0 ? (
              <Text color="secondary">No earnings yet.</Text>
            ) : null}
            {earnings.data?.map((e) => (
              <Inline key={e.rowId} justify="between" align="center" gap="sm" flexWrap>
                <Stack gap="none">
                  <Text>{partLabel(e.part)}</Text>
                  <Text variant="caption" color="secondary">
                    {formatDateTime(e.createdAt)} · {e.status}
                  </Text>
                </Stack>
                <Text weight="semibold">{formatRupees(e.amount)}</Text>
              </Inline>
            ))}
          </Stack>
        </CardBody>
      </Card>
    </Stack>
  );
}
