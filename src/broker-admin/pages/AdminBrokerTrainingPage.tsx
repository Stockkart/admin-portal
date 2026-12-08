import { PageHeader, Stack } from '@inventory-platform/ui-kit';
import {
  useBrokerTrainingQuery,
  useConfirmTrainingMutation,
  useForfeitTrainingMutation,
} from '../queries/hooks';
import { OrderQueue } from '../ui/OrderQueue';

/** Orders where the broker's training bonus waits for an admin to confirm the training happened. */
export function AdminBrokerTrainingPage() {
  const query = useBrokerTrainingQuery();
  const confirm = useConfirmTrainingMutation();
  const forfeit = useForfeitTrainingMutation();
  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Broker training"
        description="Confirm that training was given to release the held training bonus, or forfeit it."
      />
      <OrderQueue
        orders={query.data}
        loading={query.isLoading}
        loadError={query.error}
        approveLabel="Confirm training"
        approve={confirm}
        forfeit={forfeit}
      />
    </Stack>
  );
}
