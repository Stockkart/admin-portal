import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@inventory-platform/ui-kit';
import type { KycChangeResponse } from '../model/types';

/** Field by field: current against requested, only for the fields the request changes. Values are the API's masked text. */
export function KycChangeTable({ change: c }: { change: KycChangeResponse }) {
  const rows: [string, string | null, string | null][] = [
    ['Address', c.currentAddress, c.address],
    ['Qualification', c.currentQualification, c.qualification],
    ['Aadhaar', c.currentAadhaarMasked, c.aadhaarMasked],
    ['Account holder', c.currentHolderName, c.holderName],
    ['Bank', c.currentBankName, c.bankName],
    ['Account', c.currentAccountMasked, c.accountMasked],
    ['IFSC', c.currentIfsc, c.ifsc],
  ];
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Field</TableHeaderCell>
          <TableHeaderCell>Current</TableHeaderCell>
          <TableHeaderCell>Requested</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows
          .filter(([, , requested]) => requested !== null)
          .map(([field, current, requested]) => (
            <TableRow key={field}>
              <TableCell>{field}</TableCell>
              <TableCell>{current || '—'}</TableCell>
              <TableCell>{requested}</TableCell>
            </TableRow>
          ))}
      </TableBody>
    </Table>
  );
}
