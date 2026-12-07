import type { AuditTransactionsFilters, AuditWalletFilters } from '@inventory-platform/audit/types';

export type AuditList = 'shops' | 'transactions' | 'wallet' | 'users';

type DatedFilters = Pick<AuditTransactionsFilters | AuditWalletFilters, 'from' | 'to'>;

/**
 * `stockkart-<list>-<from>_<to>.csv` for the dated lists with a range, else
 * `stockkart-<list>-<YYYYMMDD>.csv` with today's IST day. `getBlob` returns no headers, so the
 * name is made here.
 */
export function csvFileName(list: AuditList, filters: object, today: string): string {
  const { from, to } = filters as Partial<DatedFilters>;
  if ((list === 'transactions' || list === 'wallet') && from && to) {
    return `stockkart-${list}-${from}_${to}.csv`;
  }
  return `stockkart-${list}-${today.replaceAll('-', '')}.csv`;
}

/** Saves a blob through a temporary link. */
export function downloadCsv(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
