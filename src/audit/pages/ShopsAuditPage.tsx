import { useState, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Checkbox,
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
} from '@inventory-platform/ui-kit';
import type {
  AuditAddOnRow,
  AuditShopRow,
  AuditShopsFilters,
  AuditShopsSummary,
  ShopDisplayStatus,
} from '@inventory-platform/audit/types';
import { ADMIN_PATHS } from '../../admin/session/adminGuard';
import { adminErrorMessage, formatAdminDate } from '../../plan-admin/admin/format';
import { useAdminPlansQuery } from '../../plan-admin/queries/admin.hooks';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import { auditApi } from '../api/audit.api';
import { PAGE_SIZES, parseShopsFilters, toShopsSearchParams } from '../filters';
import { useAuditShopsQuery } from '../queries/hooks';
import { csvFileName, downloadCsv } from '../ui/downloadCsv';
import { ExportCsvButton } from '../ui/ExportCsvButton';
import { SHOP_STATUS_LABELS, SHOP_STATUS_VARIANTS } from '../ui/labels';
import { PhoneLink } from '../ui/PhoneLink';
import { todayIst } from '../ui/todayIst';
import { useDebouncedSearch } from '../ui/useDebouncedSearch';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...(Object.keys(SHOP_STATUS_LABELS) as ShopDisplayStatus[]).map((value) => ({
    value,
    label: SHOP_STATUS_LABELS[value],
  })),
];

const EXPIRING_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '7', label: '7 days' },
  { value: '15', label: '15 days' },
  { value: '30', label: '30 days' },
] as const;

const COLUMNS = 8;

type Tile = {
  label: string;
  count: (summary: AuditShopsSummary) => number;
  /** The filter change a click makes; null for a tile the API cannot filter by. */
  patch: Partial<AuditShopsFilters> | null;
  isActive: (filters: AuditShopsFilters) => boolean;
};

const TILES: Tile[] = [
  {
    label: 'Total',
    count: (s) => s.total,
    patch: { status: null, expiringWithinDays: null },
    isActive: () => false,
  },
  {
    label: 'Trial',
    count: (s) => s.trial,
    patch: { status: 'TRIAL' },
    isActive: (f) => f.status === 'TRIAL',
  },
  {
    label: 'Active paid',
    count: (s) => s.activePaid,
    patch: { status: 'ACTIVE' },
    isActive: (f) => f.status === 'ACTIVE',
  },
  {
    label: 'Expiring in 7 days',
    count: (s) => s.expiringIn7Days,
    patch: { expiringWithinDays: 7 },
    isActive: (f) => f.expiringWithinDays === 7,
  },
  {
    label: 'Expiring in 30 days',
    count: (s) => s.expiringIn30Days,
    patch: { expiringWithinDays: 30 },
    isActive: (f) => f.expiringWithinDays === 30,
  },
  {
    label: 'Trial ended',
    count: (s) => s.trialEnded,
    patch: { status: 'TRIAL_ENDED' },
    isActive: (f) => f.status === 'TRIAL_ENDED',
  },
  {
    label: 'Plan expired',
    count: (s) => s.planExpired,
    patch: { status: 'PLAN_EXPIRED' },
    isActive: (f) => f.status === 'PLAN_EXPIRED',
  },
  {
    label: 'Expiry mismatch',
    count: (s) => s.expiryMismatch,
    patch: null,
    isActive: () => false,
  },
];

function clean(value: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function ContactCell({ shop }: { shop: AuditShopRow }) {
  const shopPhone = clean(shop.shopPhone);
  const ownerPhone = clean(shop.ownerPhone);
  const showOwner = ownerPhone !== null && ownerPhone !== shopPhone;
  if (!shopPhone && !showOwner) {
    return (
      <Text variant="caption" color="secondary">
        —
      </Text>
    );
  }
  return (
    <Stack gap="xs">
      {shopPhone ? <PhoneLink phone={shopPhone} role="shop" /> : null}
      {showOwner && ownerPhone ? <PhoneLink phone={ownerPhone} role="owner" /> : null}
    </Stack>
  );
}

function addOnText(addOn: AuditAddOnRow): string {
  return addOn.remainingCredits != null
    ? `${addOn.name} ${addOn.remainingCredits} left`
    : `${addOn.name} ×${addOn.quantity}`;
}

function DaysLeft({ days }: { days: number | null }) {
  if (days == null) return <Text variant="caption">—</Text>;
  const urgent = days <= 7;
  return (
    <Text
      variant="caption"
      weight={urgent ? 'bold' : 'normal'}
      color={urgent ? 'danger' : 'primary'}
    >
      {days}
    </Text>
  );
}

export function ShopsAuditPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseShopsFilters(searchParams);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const query = useAuditShopsQuery(filters);
  const plans = useAdminPlansQuery();
  const data = query.data;

  /** Any filter change goes back to the first page. */
  const change = (patch: Partial<AuditShopsFilters>) =>
    setSearchParams(toShopsSearchParams({ ...filters, ...patch, page: 0 }));

  const search = useDebouncedSearch(filters.q, (q) =>
    setSearchParams(toShopsSearchParams({ ...filters, q, page: 0 }), { replace: true }),
  );

  const onTile = (tile: Tile) => {
    if (!tile.patch) return;
    if (tile.isActive(filters)) {
      change(
        Object.fromEntries(
          Object.keys(tile.patch).map((key) => [key, null]),
        ) as Partial<AuditShopsFilters>,
      );
    } else {
      change(tile.patch);
    }
  };

  const planOptions = [
    { value: '', label: 'All plans' },
    ...(plans.data ?? []).flatMap((plan) =>
      plan.code ? [{ value: plan.code, label: plan.planName }] : [],
    ),
  ];

  const exportCsv = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const blob = await auditApi.exportShops(filters);
      downloadCsv(blob, csvFileName('shops', filters, todayIst()));
    } catch (error) {
      setExportError(adminErrorMessage(error, 'Could not export the shops.'));
    } finally {
      setExporting(false);
    }
  };

  /** The detail page offers a way back to this exact list. */
  const open = (shopId: string) =>
    navigate(`${ADMIN_PATHS.shops}/${encodeURIComponent(shopId)}`, {
      state: { fromSearch: location.search },
    });
  const onRowKey = (event: KeyboardEvent, shopId: string) => {
    if (event.key === 'Enter' && event.target === event.currentTarget) open(shopId);
  };

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Shops"
        description="Every shop with its plan, expiry, add-ons and wallet."
        actions={
          <ExportCsvButton
            exporting={exporting}
            onExport={exportCsv}
            totalItems={data?.totalItems}
          />
        }
      />

      {data ? (
        <Inline gap="sm" flexWrap>
          {TILES.map((tile) =>
            tile.patch ? (
              <Button
                key={tile.label}
                type="button"
                size="sm"
                variant={tile.isActive(filters) ? 'solid' : 'outline'}
                aria-pressed={tile.isActive(filters)}
                onClick={() => onTile(tile)}
              >
                {tile.label} {tile.count(data.summary)}
              </Button>
            ) : (
              <Text key={tile.label} variant="caption" color="secondary">
                {tile.label} {tile.count(data.summary)}
              </Text>
            ),
          )}
        </Inline>
      ) : null}

      <Card>
        <CardBody>
          <Inline gap="md" flexWrap>
            <Input
              aria-label="Search shops"
              placeholder="Shop name, shop phone or shop id"
              value={search.value}
              onChange={(event) => search.onChange(event.target.value)}
            />
            <Select
              aria-label="Status"
              value={filters.status ?? ''}
              options={STATUS_OPTIONS}
              onChange={(event) =>
                change({ status: (event.target.value || null) as ShopDisplayStatus | null })
              }
            />
            <SegmentedControl
              aria-label="Expiring within"
              size="sm"
              value={filters.expiringWithinDays ? String(filters.expiringWithinDays) : ''}
              options={EXPIRING_OPTIONS}
              onChange={(value) => change({ expiringWithinDays: value ? Number(value) : null })}
            />
            <Select
              aria-label="Plan"
              value={filters.planCode}
              options={planOptions}
              onChange={(event) => change({ planCode: event.target.value })}
            />
            <Checkbox
              label="Show inactive"
              checked={filters.includeInactive}
              onChange={(event) => change({ includeInactive: event.target.checked })}
            />
          </Inline>
        </CardBody>
      </Card>

      {query.isError ? (
        <Alert variant="danger">
          {adminErrorMessage(query.error, 'Could not load the shops.')}
        </Alert>
      ) : null}
      {exportError ? <Alert variant="danger">{exportError}</Alert> : null}

      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Shop</TableHeaderCell>
            <TableHeaderCell>Contact</TableHeaderCell>
            <TableHeaderCell>Plan</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell>Expires</TableHeaderCell>
            <TableHeaderCell>Days left</TableHeaderCell>
            <TableHeaderCell>Add-ons</TableHeaderCell>
            <TableHeaderCell>Wallet</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {query.isLoading ? (
            <TableLoadingRow colSpan={COLUMNS} label="Loading shops…" />
          ) : !data || data.entries.length === 0 ? (
            <TableEmptyRow colSpan={COLUMNS} message="No shops match these filters." />
          ) : (
            data.entries.map((shop) => (
              <TableRow
                key={shop.shopId}
                tabIndex={0}
                onClick={() => open(shop.shopId)}
                onKeyDown={(event) => onRowKey(event, shop.shopId)}
              >
                <TableCell>
                  <Link
                    to={`${ADMIN_PATHS.shops}/${encodeURIComponent(shop.shopId)}`}
                    state={{ fromSearch: location.search }}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Text as="span" weight="semibold">
                      {shop.shopName}
                    </Text>
                  </Link>
                  {shop.verticalId === 'hr' ? <Badge variant="neutral">HR only</Badge> : null}
                  {shop.shopState ? (
                    <Text variant="caption" color="secondary">
                      {shop.shopState}
                    </Text>
                  ) : null}
                </TableCell>
                <TableCell>
                  <ContactCell shop={shop} />
                </TableCell>
                <TableCell>{shop.planName ?? shop.planCode ?? '—'}</TableCell>
                <TableCell>
                  <Badge variant={SHOP_STATUS_VARIANTS[shop.status]}>
                    {SHOP_STATUS_LABELS[shop.status]}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Inline gap="xs">
                    <Text variant="caption">{formatAdminDate(shop.expiresAt)}</Text>
                    {shop.expiryMismatch ? <Badge variant="warning">Date mismatch</Badge> : null}
                  </Inline>
                </TableCell>
                <TableCell>
                  <DaysLeft days={shop.daysLeft} />
                </TableCell>
                <TableCell>
                  {shop.activeAddOns.length === 0 ? (
                    <Text variant="caption" color="secondary">
                      —
                    </Text>
                  ) : (
                    <Text variant="caption">{shop.activeAddOns.map(addOnText).join(', ')}</Text>
                  )}
                </TableCell>
                <TableCell>{formatRupees(shop.walletAvailable)}</TableCell>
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
          onPageChange={(page) => setSearchParams(toShopsSearchParams({ ...filters, page }))}
          pageSize={filters.size}
          pageSizeOptions={PAGE_SIZES}
          onPageSizeChange={(size) => change({ size })}
        />
      ) : null}
    </Stack>
  );
}
