import { PageHeader, Stack } from '@inventory-platform/ui-kit';
import {
  useApproveReviewMutation,
  useBrokerReviewsQuery,
  useForfeitReviewMutation,
} from '../queries/hooks';
import { OrderQueue } from '../ui/OrderQueue';

/** Sales a broker made to their own shop, held until an admin looks at them. */
export function AdminBrokerReviewsPage() {
  const query = useBrokerReviewsQuery();
  const approve = useApproveReviewMutation();
  const forfeit = useForfeitReviewMutation();
  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Broker sale reviews"
        description="Held sales to review. Approving releases the broker's earnings; forfeiting cancels them."
      />
      <OrderQueue
        orders={query.data}
        loading={query.isLoading}
        loadError={query.error}
        approveLabel="Approve"
        approve={approve}
        forfeit={forfeit}
      />
    </Stack>
  );
}
