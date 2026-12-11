import { Alert, Card, CardBody, CenteredLoader, Stack, Text } from '@inventory-platform/ui-kit';
import { useAdminPlansQuery } from '../../plan-admin/queries/admin.hooks';
import { errorText } from '../forms/brokerAdminForms';
import {
  useBrokerRulesAdminQuery,
  useSetCommissionRuleMutation,
  useSetPoolRuleMutation,
  useSetSellRightsMutation,
} from '../queries/hooks';
import { CommissionRuleForm } from './CommissionRuleForm';
import { PoolRuleForm } from './PoolRuleForm';
import { SellRightsEditor } from './SellRightsEditor';

/** Pool (top-level brokers) or commission cuts (children), and the sell rights, for one broker. */
export function BrokerRulesPanel({ brokerId, topLevel }: { brokerId: string; topLevel: boolean }) {
  const rules = useBrokerRulesAdminQuery(brokerId);
  const plans = useAdminPlansQuery();
  const setPool = useSetPoolRuleMutation();
  const setCommission = useSetCommissionRuleMutation();
  const setRights = useSetSellRightsMutation();

  if (rules.isLoading) return <CenteredLoader />;
  if (!rules.data)
    return <Alert variant="danger">{errorText(rules.error, 'Could not load rules.')}</Alert>;
  const data = rules.data;
  const planOptions = (plans.data ?? []).flatMap((p) =>
    p.code ? [{ code: p.code, name: p.planName }] : [],
  );
  const err = (m: { error: unknown }) => (m.error ? errorText(m.error) : null);
  // A saved rule changes `updatedAt`, which remounts the forms with the stored values.
  const version = data.updatedAt ?? 'new';

  return (
    <Card>
      <CardBody>
        <Stack gap="lg">
          <Stack gap="sm">
            <Text weight="semibold">{topLevel ? 'Pool rule' : 'Commission cuts'}</Text>
            {topLevel ? (
              <PoolRuleForm
                key={`pool-${version}`}
                initial={data.poolRule}
                plans={planOptions}
                busy={setPool.isPending}
                error={err(setPool)}
                onSubmit={(body) => setPool.mutate({ id: brokerId, body })}
              />
            ) : (
              <CommissionRuleForm
                key={`cut-${version}`}
                initial={data.commissionRule}
                busy={setCommission.isPending}
                error={err(setCommission)}
                onSubmit={(body) => setCommission.mutate({ id: brokerId, body })}
              />
            )}
          </Stack>
          <Stack gap="sm">
            <Text weight="semibold">Sell rights</Text>
            <SellRightsEditor
              key={`rights-${version}`}
              plans={planOptions}
              showCalc
              initial={data.sellRights}
              busy={setRights.isPending}
              error={err(setRights)}
              onSubmit={(rights) => setRights.mutate({ id: brokerId, rights })}
            />
          </Stack>
        </Stack>
      </CardBody>
    </Card>
  );
}
