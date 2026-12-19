import { Link } from 'react-router';
import {
  Alert,
  Card,
  CardBody,
  CenteredLoader,
  PageHeader,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { useBrokerMeQuery } from '../queries/hooks';
import { BROKER_PATHS } from '../session/brokerGuard';

const MESSAGES: Record<string, string> = {
  INVITED: 'Finish your profile and KYC so we can review your account.',
  PENDING:
    'Your account is waiting for approval. We will email you when it is reviewed. You can submit KYC now or later; it is needed before you withdraw.',
  REJECTED: 'Your account was not approved.',
};

export function BrokerAwaitingApprovalPage() {
  const me = useBrokerMeQuery(true).data;
  if (!me) return <CenteredLoader />;
  return (
    <Stack gap="md" width="full" maxWidth="md" mx="auto">
      <PageHeader title="Approval status" />
      <Card>
        <CardBody>
          <Stack gap="md">
            <Text>{MESSAGES[me.status] ?? 'Your account is active.'}</Text>
            {me.statusReason ? <Alert variant="warning">{me.statusReason}</Alert> : null}
            <Link to={BROKER_PATHS.profile}>Profile and KYC</Link>
          </Stack>
        </CardBody>
      </Card>
    </Stack>
  );
}
