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
import { BrokerTree } from '../../broker/ui/BrokerTree';
import { errorText } from '../forms/brokerAdminForms';
import { useBrokerTreeQuery } from '../queries/hooks';

export function AdminBrokerTreePage() {
  const query = useBrokerTreeQuery();
  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Broker network"
        description="Every top-level broker with the brokers under them."
      />
      <Card>
        <CardBody>
          {query.isLoading ? <CenteredLoader /> : null}
          {query.isError ? (
            <Alert variant="danger">{errorText(query.error, 'Could not load the network.')}</Alert>
          ) : null}
          {query.data && query.data.length === 0 ? (
            <Text color="secondary">No brokers yet.</Text>
          ) : null}
          {query.data ? (
            <BrokerTree
              nodes={query.data}
              actions={(n) => <Link to={`/brokers/${n.id}`}>Open</Link>}
            />
          ) : null}
        </CardBody>
      </Card>
    </Stack>
  );
}
