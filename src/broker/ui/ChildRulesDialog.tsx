import { Alert, Button, CenteredLoader, Modal, Stack, Text } from '@inventory-platform/ui-kit';
import { CommissionRuleForm } from '../../broker-admin/ui/CommissionRuleForm';
import { SellRightsEditor } from '../../broker-admin/ui/SellRightsEditor';
import { brokerErrorMessage } from '../forms/brokerForms';
import {
  useBrokerRulesQuery,
  useSetChildCommissionMutation,
  useSetChildSellRightsMutation,
} from '../queries/hooks';

/** A direct child's cuts and sell rights. The plans on offer are the ones the signed-in broker may sell. */
export function ChildRulesDialog({
  childId,
  childName,
  onClose,
}: {
  childId: string;
  childName: string;
  onClose: () => void;
}) {
  const child = useBrokerRulesQuery(childId);
  const mine = useBrokerRulesQuery(null);
  const setCommission = useSetChildCommissionMutation(childId);
  const setRights = useSetChildSellRightsMutation(childId);
  const plans = (mine.data?.effectiveSellRights ?? []).map((r) => ({
    code: r.planCode,
    name: r.planCode,
  }));
  const err = (m: { error: unknown }) => (m.error ? brokerErrorMessage(m.error) : null);
  const version = child.data?.updatedAt ?? 'new';

  return (
    <Modal open onClose={onClose} size="lg">
      <Modal.Header title={`Rules for ${childName}`} onClose={onClose} />
      <Modal.Body>
        <Stack gap="lg">
          {child.isLoading ? <CenteredLoader /> : null}
          {child.error ? <Alert variant="danger">{brokerErrorMessage(child.error)}</Alert> : null}
          {child.data ? (
            <>
              <Stack gap="sm">
                <Text weight="semibold">Commission cuts</Text>
                <CommissionRuleForm
                  key={`cut-${version}`}
                  initial={child.data.commissionRule}
                  busy={setCommission.isPending}
                  error={err(setCommission)}
                  onSubmit={(rule) => setCommission.mutate(rule)}
                />
              </Stack>
              <Stack gap="sm">
                <Text weight="semibold">Sell rights</Text>
                <SellRightsEditor
                  key={`rights-${version}`}
                  plans={plans}
                  initial={child.data.sellRights}
                  busy={setRights.isPending}
                  error={err(setRights)}
                  onSubmit={(rights) => setRights.mutate(rights)}
                />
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
