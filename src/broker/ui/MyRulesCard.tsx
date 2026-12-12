import { Alert, Card, CardBody, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import { brokerErrorMessage } from '../forms/brokerForms';
import { useBrokerRulesQuery } from '../queries/hooks';

/** The broker's own rules, read only: what the parent (or admin) set for them. */
export function MyRulesCard() {
  const rules = useBrokerRulesQuery(null);
  if (rules.isError) return <Alert variant="danger">{brokerErrorMessage(rules.error)}</Alert>;
  const data = rules.data;
  if (!data) return null;
  const { poolRule, commissionRule, effectiveSellRights } = data;

  return (
    <Card>
      <CardBody>
        <Stack gap="md">
          <Text weight="semibold">My rules</Text>
          <Text variant="caption" color="secondary">
            {poolRule
              ? 'Set by admin. You cannot change these.'
              : 'Set by your parent broker. You cannot change these.'}
          </Text>
          {poolRule ? (
            <Inline gap="lg" flexWrap>
              <Text>{`Margin ${poolRule.marginPct}%`}</Text>
              <Text>{`Payment bonus ${poolRule.paymentBonusPct}%`}</Text>
              <Text>{`Training bonus ${poolRule.trainingBonusPct}%`}</Text>
            </Inline>
          ) : (
            <Inline gap="lg" flexWrap>
              <Text>{`Margin cut ${commissionRule?.marginCut ?? '—'}%`}</Text>
              <Text>{`Payment cut ${commissionRule?.paymentCut ?? '—'}%`}</Text>
              <Text>{`Training cut ${commissionRule?.trainingCut ?? '—'}%`}</Text>
            </Inline>
          )}
          <Stack gap="xs">
            <Text weight="semibold">Sell rights</Text>
            <Text variant="caption" color="secondary">
              The most a voucher can take off, as a share of the room above the plan&apos;s base
              price. 100% is the base price.
            </Text>
            {effectiveSellRights.length === 0 ? (
              <Text color="secondary">No sell rights set yet.</Text>
            ) : (
              effectiveSellRights.map((r) => (
                <Inline key={r.planCode} justify="between" gap="sm">
                  <Text>{r.planCode}</Text>
                  <Text weight="semibold">{`${r.maxDiscountPercent}%`}</Text>
                </Inline>
              ))
            )}
          </Stack>
        </Stack>
      </CardBody>
    </Card>
  );
}
