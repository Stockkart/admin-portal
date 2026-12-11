import { useState } from 'react';
import {
  Alert,
  Button,
  FormField,
  IconButton,
  Inline,
  Input,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Text,
} from '@inventory-platform/ui-kit';
import { parsePercent, percentRangeMessage, toText } from '../forms/ruleForms';
import type { SellRight } from '../model/types';
import { SellRightCalc } from './SellRightCalc';

export interface PlanOption {
  code: string;
  name: string;
}

/** Which plans a broker may sell, each with the largest discount they may give, as a percent of the room above the base price. */
export function SellRightsEditor({
  plans,
  initial,
  onSubmit,
  busy,
  error,
  showCalc = false,
  readOnly = false,
}: {
  plans: PlanOption[];
  initial: SellRight[] | null;
  onSubmit: (rights: SellRight[]) => void;
  busy?: boolean;
  error?: string | null;
  /** Adds the rupee working per row (discount, price after), asked of the API. */
  showCalc?: boolean;
  /** Admin looking at a child broker: only the parent changes these. */
  readOnly?: boolean;
}) {
  const [rows, setRows] = useState(
    (initial ?? []).map((r) => ({ planCode: r.planCode, percent: toText(r.maxDiscountPercent) })),
  );
  const [pick, setPick] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const nameOf = (code: string) => plans.find((p) => p.code === code)?.name ?? code;
  const available = plans.filter((p) => !rows.some((r) => r.planCode === p.code));
  const chosen = available.find((p) => p.code === pick) ?? available[0];

  const submit = () => {
    const rights: SellRight[] = [];
    for (const row of rows) {
      const percent = parsePercent(row.percent);
      if (percent === null) {
        return setFormError(`${nameOf(row.planCode)}: ${percentRangeMessage('maximum discount')}`);
      }
      rights.push({ planCode: row.planCode, maxDiscountPercent: percent });
    }
    setFormError(null);
    onSubmit(rights);
  };

  return (
    <Stack gap="md">
      {formError ?? error ? <Alert variant="danger">{formError ?? error}</Alert> : null}
      <Text variant="caption" color="secondary">
        100% means the plan&apos;s base price: the most a voucher can take off (price minus base
        price, GST included). 90% takes off 90% of that room. A child broker can be given up to what
        its parent holds.
      </Text>
      {rows.length === 0 ? (
        <Text color="secondary">No plans allowed yet.</Text>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Plan</TableHeaderCell>
              <TableHeaderCell>Maximum discount (% of room)</TableHeaderCell>
              {showCalc ? (
                <>
                  <TableHeaderCell align="right">Discount</TableHeaderCell>
                  <TableHeaderCell align="right">Price after discount</TableHeaderCell>
                </>
              ) : null}
              {readOnly ? null : (
                <TableHeaderCell>
                  <Text as="span" variant="caption">
                    Remove
                  </Text>
                </TableHeaderCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.planCode}>
                <TableCell>
                  <Text weight="semibold">{nameOf(row.planCode)}</Text>
                </TableCell>
                <TableCell>
                  {readOnly ? (
                    <Text>{`${row.percent}%`}</Text>
                  ) : (
                    <Input
                      aria-label={`${nameOf(row.planCode)} maximum discount %`}
                      type="number"
                      min={0}
                      max={100}
                      step="any"
                      value={row.percent}
                      disabled={busy}
                      onChange={(e) =>
                        setRows(
                          rows.map((r) => (r === row ? { ...r, percent: e.target.value } : r)),
                        )
                      }
                    />
                  )}
                </TableCell>
                {showCalc ? (
                  <SellRightCalc planCode={row.planCode} percent={parsePercent(row.percent)} />
                ) : null}
                {readOnly ? null : (
                  <TableCell>
                    <IconButton
                      label={`Remove ${nameOf(row.planCode)}`}
                      disabled={busy}
                      onClick={() => setRows(rows.filter((r) => r !== row))}
                    >
                      ×
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {chosen && !readOnly ? (
        <Inline gap="md" align="end" flexWrap>
          <FormField label="Add plan" htmlFor="sell-add-plan">
            <Select
              id="sell-add-plan"
              value={chosen.code}
              options={available.map((p) => ({ value: p.code, label: p.name }))}
              onChange={(e) => setPick(e.target.value)}
              disabled={busy}
            />
          </FormField>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => setRows([...rows, { planCode: chosen.code, percent: '0' }])}
          >
            Add
          </Button>
        </Inline>
      ) : null}
      {readOnly ? null : (
        <Inline>
          <Button variant="solid" loading={busy} disabled={busy} onClick={submit}>
            Save sell rights
          </Button>
        </Inline>
      )}
    </Stack>
  );
}
