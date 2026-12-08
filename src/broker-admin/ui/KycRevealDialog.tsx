import { useEffect } from 'react';
import { Alert, Button, CenteredLoader, Modal, Stack, Text } from '@inventory-platform/ui-kit';
import { errorText } from '../forms/brokerAdminForms';
import { useRevealKycMutation } from '../queries/hooks';

/**
 * Fetches the plain Aadhaar and account number when mounted (one audited call) and shows them
 * until closed. Unmounting drops them: they live only in this mutation, never in the query cache.
 */
export function KycRevealDialog({ brokerId, onClose }: { brokerId: string; onClose: () => void }) {
  const { mutate, isPending, error, data } = useRevealKycMutation();
  useEffect(() => mutate(brokerId), [mutate, brokerId]);

  return (
    <Modal open onClose={onClose} size="md">
      <Modal.Header title="Full KYC numbers" onClose={onClose} />
      <Modal.Body>
        <Stack gap="md">
          <Alert variant="warning">
            This view is recorded in the audit log. Close it when done.
          </Alert>
          {isPending ? <CenteredLoader /> : null}
          {error ? <Alert variant="danger">{errorText(error)}</Alert> : null}
          {data ? (
            <>
              <Stack gap="none">
                <Text variant="caption" color="secondary">
                  Aadhaar
                </Text>
                <Text weight="semibold">{data.aadhaarNumber}</Text>
              </Stack>
              <Stack gap="none">
                <Text variant="caption" color="secondary">
                  Bank account
                </Text>
                <Text weight="semibold">{data.bankAccountNumber}</Text>
              </Stack>
            </>
          ) : null}
        </Stack>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
