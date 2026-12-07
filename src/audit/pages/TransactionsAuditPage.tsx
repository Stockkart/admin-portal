import { Fragment, useState, type MouseEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Checkbox,
  IconButton,
  Inline,
  Input,
  PageHeader,
  PaginationBar,
  SegmentedControl,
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
  type BadgeVariant,
} from '@inventory-platform/ui-kit';
import type {
  AuditDateBy,
  AuditKind,
  AuditOrderStatus,
  AuditTransactionRow,
  AuditTransactionsFilters,
  AuditTransactionTotals,
} from '@inventory-platform/audit/types';
import { ADMIN_PATHS } from '../../admin/session/adminGuard';
import { adminErrorMessage, formatAdminDate } from '../../plan-admin/admin/format';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { auditApi } from '../api/audit.api';
import { parseTransactionsFilters, toTransactionsSearchParams } from '../filters';
import { useAuditTransactionsQuery } from '../queries/hooks';
import { csvFileName, downloadCsv } from '../ui/downloadCsv';
import { todayIst } from '../ui/todayIst';
import { useDebouncedSearch } from '../ui/useDebouncedSearch';

const DATE_BY_OPTIONS = [
  { value: 'paid', label: 'Paid' },
  { value: 'created', label: 'Created' },
] as const;

const STATUS_LABELS: Record<AuditOrderStatus, string> = {
  CREATED: 'Created',
  PAYMENT_PENDING: 'Payment pending',
  PAID: 'Paid',
  FULFILLED: 'Fulfilled',
  PAYMENT_FAILED: 'Payment failed',
  EXPIRED: 'Expired',
  FULFILMENT_FAILED: 'Fulfilment failed',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
};

const STATUS_VARIANTS: Record<AuditOrderStatus, BadgeVariant> = {
  CREATED: 'neutral',
  PAYMENT_PENDING: 'warning',
  PAID: 'info',
  FULFILLED: 'success',
  PAYMENT_FAILED: 'danger',
  EXPIRED: 'neutral',
  FULFILMENT_FAILED: 'danger',
  CANCELLED: 'neutral',
  REFUNDED: 'warning',
};

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...(Object.keys(STATUS_LABELS) as AuditOrderStatus[]).map((value) => ({
    value,
    label: STATUS_LABELS[value],
  })),
];

const KIND_LABELS: Record<AuditKind, string> = {
  PLAN: 'Plan',
  ADD_ON_ONLY: 'Add-on only',
  UPGRADE: 'Upgrade',
  GRANT: 'Grant',
  LEGACY: 'Legacy',
};

const KIND_OPTIONS = [
  { value: '', label: 'All kinds' },
  ...(Object.keys(KIND_LABELS) as AuditKind[]).map((value) => ({
    value,
    label: KIND_LABELS[value],
  })),
];

const COLUMNS = 12;
const PAGE_SIZES = [25, 50, 100] as const;

const money = (amount: number | null) => (amount === null ? '—' : formatRupees(amount));

function rowKey(row: AuditTransactionRow): string {
  return row.orderId ?? row.transactionId ?? `${row.shopId}-${row.createdAt ?? ''}`;
}

/** A cell's text, greyed through the ui-kit muted colour on a grant row. */
function Cell({
  muted,
  children,
  caption = true,
}: {
  muted: boolean;
  children: React.ReactNode;
  caption?: boolean;
}) {
  return (
    <Text
      variant={caption ? 'caption' : 'body'}
      color={muted ? 'muted' : 'primary'}
      {...(muted ? { 'data-muted-text': true } : {})}
    >
      {children}
    </Text>
  );
}

function GstCell({ row, muted }: { row: AuditTransactionRow; muted: boolean }) {
  if (row.gstAmount === null) return <Cell muted={muted}>—</Cell>;
  return (
    <Inline gap="xs">
      <Cell muted={muted}>{formatRupees(row.gstAmount)}</Cell>
      {row.gstEstimated ? (
        <Text variant="micro" color="secondary">
          est.
        </Text>
      ) : null}
    </Inline>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <Stack gap="xs">
      <Text variant="micro" color="secondary">
        {label}
      </Text>
      <Text variant="caption">{value}</Text>
    </Stack>
  );
}

function RowDetails({ row }: { row: AuditTransactionRow }) {
  return (
    <Inline gap="lg" flexWrap>
      <Detail label="Subtotal" value={row.subtotal === null ? null : formatRupees(row.subtotal)} />
      <Detail
        label="Discounts"
        value={row.discountTotal === null ? null : formatRupees(row.discountTotal)}
      />
      <Detail
        label="Upgrade credit"
        value={row.upgradeCredit === null ? null : formatRupees(row.upgradeCredit)}
      />
      <Detail
        label="Wallet used"
        value={row.walletCredit === null ? null : formatRupees(row.walletCredit)}
      />
      <Detail
        label="Taxable"
        value={row.taxableAmount === null ? null : formatRupees(row.taxableAmount)}
      />
      <Detail
        label={row.gstEstimated ? 'GST (estimated)' : 'GST'}
        value={row.gstAmount === null ? null : formatRupees(row.gstAmount)}
      />
      <Detail label="Charged" value={row.amount === null ? null : formatRupees(row.amount)} />
      <Detail
        label="Refunded"
        value={row.refundedAmount === null ? null : formatRupees(row.refundedAmount)}
      />
      <Detail label="Net" value={row.netAmount === null ? null : formatRupees(row.netAmount)} />
      <Detail label="Plan" value={row.planName} />
      <Detail label="Items" value={row.itemSummary} />
      <Detail label="Provider" value={row.provider} />
      <Detail label="Payment method" value={row.paymentMethod} />
      <Detail label="Gateway order id" value={row.providerOrderId} />
      <Detail label="Gateway payment id" value={row.providerPaymentId} />
      <Detail label="Order id" value={row.orderId} />
      <Detail label="Transaction id" value={row.transactionId} />
      <Detail label="Created" value={row.createdAt ? formatAdminDate(row.createdAt) : null} />
      <Detail label="Paid" value={row.paidAt ? formatAdminDate(row.paidAt) : null} />
      <Detail label="Late payment" value={row.latePayment ? 'Yes' : null} />
      <Detail label="Failure reason" value={row.failureReason} />
      <Detail label="Refunded on" value={row.refundedAt ? formatAdminDate(row.refundedAt) : null} />
      <Detail label="Refund reason" value={row.refundReason} />
      <Detail label="Refund source" value={row.refundSource} />
    </Inline>
  );
}

function TotalsLine({ totals, dateBy }: { totals: AuditTransactionTotals; dateBy: AuditDateBy }) {
  const legacy = totals.legacyCharged !== 0 || totals.legacyRefunded !== 0;
  return (
    <Stack gap="xs">
      <Text variant="caption">
        {dateBy === 'created' ? <Badge variant="info">by created date</Badge> : null}{' '}
        <span>{`Count ${totals.count}`}</span>
        {` · Charged ${formatRupees(totals.charged)}`}
        {` · GST ${formatRupees(totals.gst)}`}
        {totals.gstEstimatedRows > 0 ? ` (${totals.gstEstimatedRows} est.)` : ''}
        {` · Refunded ${formatRupees(totals.refunded)}`}
        {` · Net ${formatRupees(totals.net)}`}
        {` · Wallet used ${formatRupees(totals.walletUsed)}`}
      </Text>
      {legacy ? (
        <Text variant="caption" color="secondary">
          {`Legacy charged ${formatRupees(totals.legacyCharged)} · Legacy refunded ${formatRupees(
            totals.legacyRefunded,
          )} (not in the totals above)`}
        </Text>
      ) : null}
      {totals.grantCount > 0 ? (
        <Text variant="caption" color="secondary">
          {`${totals.grantCount} grants (no money)`}
        </Text>
      ) : null}
    </Stack>
  );
}

export function TransactionsAuditPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = todayIst();
  const filters = parseTransactionsFilters(searchParams, today);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

  const query = useAuditTransactionsQuery(filters);
  const data = query.data;

  /** Any filter change goes back to the first page. */
  const change = (patch: Partial<AuditTransactionsFilters>) =>
    setSearchParams(toTransactionsSearchParams({ ...filters, ...patch, page: 0 }, today));

  const search = useDebouncedSearch(filters.q, (q) =>
    setSearchParams(toTransactionsSearchParams({ ...filters, q, page: 0 }, today), {
      replace: true,
    }),
  );

  const exportCsv = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const blob = await auditApi.exportTransactions(filters);
      downloadCsv(blob, csvFileName('transactions', filters, today));
    } catch (error) {
      setExportError(adminErrorMessage(error, 'Could not export the transactions.'));
    } finally {
      setExporting(false);
    }
  };

  const toggle = (key: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  const openShop = (event: MouseEvent, shopId: string) => {
    event.stopPropagation();
    event.preventDefault();
    navigate(`${ADMIN_PATHS.shops}/${encodeURIComponent(shopId)}`);
  };

  const wholeHistory = Boolean(filters.shopId) && filters.from === null && filters.to === null;
  const shopLabel = data?.entries[0]?.shopName ?? filters.shopId;

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Transactions"
        description="Every plan order, legacy payment and grant."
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
              <Inline gap="xs">
                <Text variant="caption" color="secondary">
                  Date by
                </Text>
                <SegmentedControl
                  aria-label="Date by"
                  size="sm"
                  value={filters.dateBy}
                  options={DATE_BY_OPTIONS}
                  onChange={(value) => change({ dateBy: value })}
                />
              </Inline>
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
                aria-label="Status"
                value={filters.status ?? ''}
                options={STATUS_OPTIONS}
                onChange={(event) =>
                  change({ status: (event.target.value || null) as AuditOrderStatus | null })
                }
              />
              <Select
                aria-label="Kind"
                value={filters.kind ?? ''}
                options={KIND_OPTIONS}
                onChange={(event) =>
                  change({ kind: (event.target.value || null) as AuditKind | null })
                }
              />
              <Checkbox
                label="Refunded only"
                checked={filters.refunded === true}
                onChange={(event) => change({ refunded: event.target.checked ? true : null })}
              />
              <Input
                aria-label="Search transactions"
                placeholder="Receipt or gateway id"
                value={search.value}
                onChange={(event) => search.onChange(event.target.value)}
              />
            </Inline>
            {filters.shopId ? (
              <Inline gap="sm">
                {wholeHistory ? (
                  <Text variant="caption">{`All dates for ${shopLabel}`}</Text>
                ) : null}
                {!wholeHistory ? <Text variant="caption">{`Shop: ${shopLabel}`}</Text> : null}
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

      {data ? <TotalsLine totals={data.totals} dateBy={filters.dateBy} /> : null}

      {query.isError ? (
        <Alert variant="danger">
          {adminErrorMessage(query.error, 'Could not load the transactions.')}
        </Alert>
      ) : null}
      {exportError ? <Alert variant="danger">{exportError}</Alert> : null}

      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Details</TableHeaderCell>
            <TableHeaderCell>Date</TableHeaderCell>
            <TableHeaderCell>Shop</TableHeaderCell>
            <TableHeaderCell>Kind</TableHeaderCell>
            <TableHeaderCell>Items</TableHeaderCell>
            <TableHeaderCell>Charged</TableHeaderCell>
            <TableHeaderCell>GST</TableHeaderCell>
            <TableHeaderCell>Wallet</TableHeaderCell>
            <TableHeaderCell>Refunded</TableHeaderCell>
            <TableHeaderCell>Net</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell>Receipt</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {query.isLoading ? (
            <TableLoadingRow colSpan={COLUMNS} label="Loading transactions…" />
          ) : !data || data.entries.length === 0 ? (
            <TableEmptyRow colSpan={COLUMNS} message="No transactions match these filters." />
          ) : (
            data.entries.map((row) => {
              const key = rowKey(row);
              const muted = row.kind === 'GRANT';
              const open = expanded.has(key);
              const date =
                filters.dateBy === 'created' ? row.createdAt : row.paidAt ?? row.createdAt;
              return (
                <Fragment key={key}>
                  <TableRow data-muted={muted ? 'true' : undefined} onClick={() => toggle(key)}>
                    <TableCell>
                      <IconButton
                        label={open ? 'Hide details' : 'Show details'}
                        aria-expanded={open}
                        size="sm"
                        onClick={(event: MouseEvent) => {
                          event.stopPropagation();
                          toggle(key);
                        }}
                      >
                        {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </IconButton>
                    </TableCell>
                    <TableCell>
                      <Cell muted={muted}>{formatAdminDate(date)}</Cell>
                    </TableCell>
                    <TableCell>
                      <Text
                        as="a"
                        weight="semibold"
                        color={muted ? 'muted' : 'primary'}
                        href={`${ADMIN_PATHS.shops}/${encodeURIComponent(row.shopId)}`}
                        onClick={(event: MouseEvent) => openShop(event, row.shopId)}
                      >
                        {row.shopName ?? row.shopId}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Cell muted={muted}>{KIND_LABELS[row.kind]}</Cell>
                    </TableCell>
                    <TableCell>
                      <Cell muted={muted}>{row.itemSummary ?? row.planName ?? '—'}</Cell>
                    </TableCell>
                    <TableCell>
                      <Cell muted={muted}>{money(row.amount)}</Cell>
                    </TableCell>
                    <TableCell>
                      <GstCell row={row} muted={muted} />
                    </TableCell>
                    <TableCell>
                      <Cell muted={muted}>{money(row.walletCredit)}</Cell>
                    </TableCell>
                    <TableCell>
                      <Cell muted={muted}>{money(row.refundedAmount)}</Cell>
                    </TableCell>
                    <TableCell>
                      <Cell muted={muted}>{money(row.netAmount)}</Cell>
                    </TableCell>
                    <TableCell>
                      {row.status ? (
                        <Badge
                          variant={STATUS_VARIANTS[row.status as AuditOrderStatus] ?? 'neutral'}
                        >
                          {STATUS_LABELS[row.status as AuditOrderStatus] ?? row.status}
                        </Badge>
                      ) : (
                        <Cell muted={muted}>—</Cell>
                      )}
                    </TableCell>
                    <TableCell>
                      <Cell muted={muted}>{row.receiptNumber ?? '—'}</Cell>
                    </TableCell>
                  </TableRow>
                  {open ? (
                    <TableRow>
                      <TableCell colSpan={COLUMNS}>
                        <RowDetails row={row} />
                      </TableCell>
                    </TableRow>
                  ) : null}
                </Fragment>
              );
            })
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
            setSearchParams(toTransactionsSearchParams({ ...filters, page }, today))
          }
          pageSize={filters.size}
          pageSizeOptions={PAGE_SIZES}
          onPageSizeChange={(size) => change({ size })}
        />
      ) : null}
    </Stack>
  );
}
