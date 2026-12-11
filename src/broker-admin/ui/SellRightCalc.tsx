import { Badge, TableCell, Text } from '@inventory-platform/ui-kit';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { errorText } from '../forms/brokerAdminForms';
import { useSellRightPreviewQuery } from '../queries/hooks';

const Dash = () => <TableCell align="right">—</TableCell>;

/**
 * The three working cells of one sell-right row: the discount in rupees, the price after it, and the
 * highest percent that keeps the plan at its base price. Every figure comes from the API.
 */
export function SellRightCalc({ planCode, percent }: { planCode: string; percent: number | null }) {
  const query = useSellRightPreviewQuery(planCode, percent);
  const p = percent === null ? undefined : query.data;

  if (percent !== null && query.error) {
    return (
      <TableCell colSpan={3}>
        <Text color="secondary">{errorText(query.error)}</Text>
      </TableCell>
    );
  }
  if (!p) {
    return (
      <>
        <Dash />
        <Dash />
        <Dash />
      </>
    );
  }
  if (p.message) {
    return (
      <TableCell colSpan={3}>
        <Text color="secondary">{p.message}</Text>
      </TableCell>
    );
  }
  return (
    <>
      <TableCell align="right">{formatRupees(p.discount ?? 0)}</TableCell>
      <TableCell align="right">{formatRupees(p.priceAfter ?? 0)}</TableCell>
      <TableCell align="right">
        <Text>{`${p.maxPercent}% (${formatRupees(p.maxAmount ?? 0)})`}</Text>
        <Badge variant={p.withinLimit ? 'success' : 'danger'}>
          {p.withinLimit ? 'Within limit' : 'Above limit'}
        </Badge>
      </TableCell>
    </>
  );
}
