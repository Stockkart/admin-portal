import { useState, type MouseEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  Alert,
  Button,
  Card,
  CardBody,
  Input,
  Inline,
  PageHeader,
  PaginationBar,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TableLoadingRow,
  TableRow,
  Text,
} from '@inventory-platform/ui-kit';
import type {
  AuditWalletFilters,
  AuditWalletRow,
  AuditWalletSource,
  AuditWalletTotals,
} from '@inventory-platform/audit/types';
import { ADMIN_PATHS } from '../../admin/session/adminGuard';
import { adminErrorMessage, formatAdminDate } from '../../plan-admin/admin/format';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { auditApi } from '../api/audit.api';
import { parseWalletFilters, toWalletSearchParams } from '../filters';
import { useAuditWalletQuery } from '../queries/hooks';
import { csvFileName, downloadCsv } from '../ui/downloadCsv';
import { todayIst } from '../ui/todayIst';
import { useDebouncedSearch } from '../ui/useDebouncedSearch';

const SOURCE_LABELS: Record<AuditWalletSource, string> = {
  REFERRAL_REWARD: 'Referral reward',
  ORDER_RESERVATION: 'Order reservation',
  RESERVATION_RELEASE: 'Reservation release',
  ORDER_REDEMPTION: 'Order redemption',
  MANUAL_ADJUSTMENT: 'Manual adjustment',
  CLAWBACK: 'Clawback',
  ORDER_REFUND: 'Order refund',
};

const SOURCE_OPTIONS = [
  { value: '', label: 'All sources' },
  ...(Object.keys(SOURCE_LABELS) as AuditWalletSource[]).map((value) => ({
    value,
    label: SOURCE_LABELS[value],
  })),
];

const COLUMNS = 7;
const PAGE_SIZES = [25, 50, 100] as const;

function TotalsLine({ totals }: { totals: AuditWalletTotals }) {
  return (
    <Stack gap="xs">
      <Text variant="caption">
        {`Rewards credited ${formatRupees(totals.rewardsCredited)}`}
        {` · Spent on orders ${formatRupees(totals.spentOnOrders)}`}
        {` · Refunded to wallet ${formatRupees(totals.refundedToWallet)}`}
        {` · Clawed back ${formatRupees(totals.clawedBack)}`}
        {` · Manual net ${formatRupees(totals.manualAdjustmentsNet)}`}
      </Text>
      <Text variant="caption" color="secondary">
        {`Outstanding liability (all wallets) ${formatRupees(totals.outstandingLiability)}`}
        {` · Unrecovered clawback (all wallets) ${formatRupees(totals.unrecoveredClawback)}`}
      </Text>
    </Stack>
  );
}

/** Only a plain left-click is taken over; ctrl/cmd/shift/middle-click keep the browser's link behaviour. */
function isPlainLeftClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function LinkedCell({ row }: { row: AuditWalletRow }) {
  if (row.linkedOrderId) {
    return (
      <Text variant="caption" data-linked-order="">
        {row.linkedOrderId}
      </Text>
    );
  }
  if (row.referral?.refereeShopName) {
    return <Text variant="caption">{`Referee: ${row.referral.refereeShopName}`}</Text>;
  }
  return <Text variant="caption">—</Text>;
}

export function WalletAuditPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = todayIst();
  const filters = parseWalletFilters(searchParams, today);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const query = useAuditWalletQuery(filters);
  const data = query.data;

  /** Any filter change goes back to the first page. */
  const change = (patch: Partial<AuditWalletFilters>) =>
    setSearchParams(toWalletSearchParams({ ...filters, ...patch, page: 0 }, today));

  const search = useDebouncedSearch(filters.q, (q) =>
    setSearchParams(toWalletSearchParams({ ...filters, q, page: 0 }, today), { replace: true }),
  );

  const exportCsv = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const blob = await auditApi.exportWallet(filters);
      downloadCsv(blob, csvFileName('wallet', filters, today));
    } catch (error) {
      setExportError(adminErrorMessage(error, 'Could not export the wallet ledger.'));
    } finally {
      setExporting(false);
    }
  };

  const openShop = (event: MouseEvent, shopId: string) => {
    event.stopPropagation();
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    navigate(`${ADMIN_PATHS.shops}/${encodeURIComponent(shopId)}`);
  };

  const wholeHistory = Boolean(filters.shopId) && filters.from === null && filters.to === null;
  const shopLabel = data?.entries[0]?.shopName ?? filters.shopId;

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Wallet"
        description="Every referral wallet movement: rewards, spend, refunds, clawbacks and adjustments."
        actions={
          <Button type="button" variant="outline" disabled={exporting} onClick={exportCsv}>
            Export CSV
          </Button>
        }
      />

      <Card>
        <CardBody>
          <Stack gap="sm">
            <Inline gap="md" flexWrap>
              <Input
                type="date"
                aria-label="From"
                value={filters.from ?? ''}
                onChange={(event) => change({ from: event.target.value || null })}
              />
              <Input
                type="date"
                aria-label="To"
                value={filters.to ?? ''}
                onChange={(event) => change({ to: event.target.value || null })}
              />
              <Select
                aria-label="Source"
                value={filters.source ?? ''}
                options={SOURCE_OPTIONS}
                onChange={(event) =>
                  change({ source: (event.target.value || null) as AuditWalletSource | null })
                }
              />
              <Input
                aria-label="Search wallet"
                placeholder="Reference or source id"
                value={search.value}
                onChange={(event) => search.onChange(event.target.value)}
              />
            </Inline>
            {filters.shopId ? (
              <Inline gap="sm">
                <Text variant="caption">
                  {wholeHistory ? `All dates for ${shopLabel}` : `Shop: ${shopLabel}`}
                </Text>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => change({ shopId: '', from: null, to: null })}
                >
                  Clear shop
                </Button>
              </Inline>
            ) : null}
          </Stack>
        </CardBody>
      </Card>

      {data ? <TotalsLine totals={data.totals} /> : null}

      {query.isError ? (
        <Alert variant="danger">
          {adminErrorMessage(query.error, 'Could not load the wallet ledger.')}
        </Alert>
      ) : null}
      {exportError ? <Alert variant="danger">{exportError}</Alert> : null}

      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Date</TableHeaderCell>
            <TableHeaderCell>Shop</TableHeaderCell>
            <TableHeaderCell>Type</TableHeaderCell>
            <TableHeaderCell>Amount</TableHeaderCell>
            <TableHeaderCell>Available after</TableHeaderCell>
            <TableHeaderCell>Order / referee</TableHeaderCell>
            <TableHeaderCell>Note</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {query.isLoading ? (
            <TableLoadingRow colSpan={COLUMNS} label="Loading wallet ledger…" />
          ) : !data || data.entries.length === 0 ? (
            <TableEmptyRow colSpan={COLUMNS} message="No wallet entries match these filters." />
          ) : (
            data.entries.map((row) => (
              <TableRow key={row.entryId}>
                <TableCell>
                  <Text variant="caption">{formatAdminDate(row.createdAt)}</Text>
                </TableCell>
                <TableCell>
                  <Text
                    as="a"
                    weight="semibold"
                    href={`${ADMIN_PATHS.shops}/${encodeURIComponent(row.shopId)}`}
                    onClick={(event: MouseEvent) => openShop(event, row.shopId)}
                  >
                    {row.shopName ?? row.shopId}
                  </Text>
                </TableCell>
                <TableCell>
                  <Text variant="caption">{SOURCE_LABELS[row.source] ?? row.source}</Text>
                </TableCell>
                <TableCell>
                  <Text
                    variant="caption"
                    color={row.amount < 0 ? 'danger' : 'primary'}
                    data-amount={row.amount < 0 ? 'negative' : 'positive'}
                  >
                    {formatRupees(row.amount)}
                  </Text>
                </TableCell>
                <TableCell>
                  <Text variant="caption">{formatRupees(row.availableAfter)}</Text>
                </TableCell>
                <TableCell>
                  <LinkedCell row={row} />
                </TableCell>
                <TableCell>
                  <Text variant="caption">{row.note ?? '—'}</Text>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {data ? (
        <PaginationBar
          page={filters.page}
          totalPages={data.totalPages}
          totalItems={data.totalItems}
          disabled={query.isFetching}
          onPageChange={(page) =>
            setSearchParams(toWalletSearchParams({ ...filters, page }, today))
          }
          pageSize={filters.size}
          pageSizeOptions={PAGE_SIZES}
          onPageSizeChange={(size) => change({ size })}
        />
      ) : null}
    </Stack>
  );
}
