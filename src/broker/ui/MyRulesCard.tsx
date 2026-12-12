import { Alert, Card, CardBody, Inline, Stack, Text } from '@inventory-platform/ui-kit';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { brokerErrorMessage } from '../forms/brokerForms';
import { useBrokerRulesQuery, useMySellRightPreviewQuery } from '../queries/hooks';

/** The broker's own rules, read only: what the parent (or admin) set for them. */
export function MyRulesCard() {
  const rules = useBrokerRulesQuery(null);
  const examples = useMySellRightPreviewQuery().data ?? [];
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
              effectiveSellRights.map((r) => {
                const e = examples.find((x) => x.planCode === r.planCode);
                return (
                  <Stack key={r.planCode} gap="none">
                    <Inline justify="between" gap="sm">
                      <Text>{e?.planName ?? r.planCode}</Text>
                      <Text weight="semibold">{`${r.maxDiscountPercent}%`}</Text>
                    </Inline>
                    {e?.message ? (
                      <Text variant="caption" color="secondary">
                        {e.message}
                      </Text>
                    ) : e ? (
                      <Inline justify="between" gap="sm">
                        <Text variant="caption" color="secondary">
                          Takes off
                        </Text>
                        <Text variant="caption">{formatRupees(e.discount ?? 0)}</Text>
                        <Text variant="caption" color="secondary">
                          Price after
                        </Text>
                        <Text variant="caption">{formatRupees(e.priceAfter ?? 0)}</Text>
                      </Inline>
                    ) : null}
                  </Stack>
                );
              })
            )}
          </Stack>
        </Stack>
      </CardBody>
    </Card>
  );
}
