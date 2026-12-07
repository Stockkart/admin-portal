import { useState, type KeyboardEvent, type MouseEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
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
  AuditMembershipRow,
  AuditUserRole,
  AuditUserRow,
  AuditUsersFilters,
  AuditUsersSummary,
} from '@inventory-platform/audit/types';
import { ADMIN_PATHS } from '../../admin/session/adminGuard';
import { adminErrorMessage, formatAdminDate } from '../../plan-admin/admin/format';
import { auditApi } from '../api/audit.api';
import { parseUsersFilters, toUsersSearchParams } from '../filters';
import { useAuditUsersQuery } from '../queries/hooks';
import { csvFileName, downloadCsv } from '../ui/downloadCsv';
import { isPlainLeftClick } from '../ui/isPlainLeftClick';
import { membershipDetail } from '../ui/membershipText';
import { PhoneLink } from '../ui/PhoneLink';
import { todayIst } from '../ui/todayIst';
import { useDebouncedSearch } from '../ui/useDebouncedSearch';

const ROLE_OPTIONS: { value: '' | AuditUserRole; label: string }[] = [
  { value: '', label: 'All roles' },
  { value: 'OWNER', label: 'Owner' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'CASHIER', label: 'Cashier' },
  { value: 'WORKER', label: 'Worker' },
  { value: 'SUPER_USER', label: 'Super user' },
];

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const COLUMNS = 7;
const PAGE_SIZES = [25, 50, 100] as const;

type Tile = {
  label: string;
  count: (summary: AuditUsersSummary) => number;
  /** The filter change a click makes; null for a plain count the API cannot filter by. */
  patch: Partial<AuditUsersFilters> | null;
  isActive: (filters: AuditUsersFilters) => boolean;
};

const roleTile = (label: string, role: AuditUserRole): Tile => ({
  label,
  count: (s) => s.byRole[role],
  patch: { role },
  isActive: (f) => f.role === role,
});

const TILES: Tile[] = [
  {
    label: 'Users',
    count: (s) => s.totalUsers,
    patch: { role: null, active: null, membership: null, multiShop: null },
    isActive: () => false,
  },
  {
    label: 'Active',
    count: (s) => s.active,
    patch: { active: true },
    isActive: (f) => f.active === true,
  },
  {
    label: 'Owners',
    count: (s) => s.owners,
    patch: { membership: 'OWNER' },
    isActive: (f) => f.membership === 'OWNER',
  },
  roleTile('Admins', 'ADMIN'),
  roleTile('Managers', 'MANAGER'),
  roleTile('Cashiers', 'CASHIER'),
  roleTile('Workers', 'WORKER'),
  roleTile('Super users', 'SUPER_USER'),
  {
    label: 'Multi-shop',
    count: (s) => s.multiShopUsers,
    patch: { multiShop: true },
    isActive: (f) => f.multiShop === true,
  },
  {
    label: 'No shop',
    count: (s) => s.usersWithoutShop,
    patch: { membership: 'NONE' },
    isActive: (f) => f.membership === 'NONE',
  },
  {
    label: 'Pending invites',
    count: (s) => s.pendingInvites,
    patch: null,
    isActive: () => false,
  },
];

function statusValue(active: boolean | null): string {
  if (active === null) return '';
  return active ? 'active' : 'inactive';
}

function MembershipLine({
  membership,
  onOpenShop,
}: {
  membership: AuditMembershipRow;
  onOpenShop: (event: MouseEvent, shopId: string) => void;
}) {
  const color = membership.active ? 'primary' : 'secondary';
  return (
    <Inline gap="xs" data-membership={membership.active ? 'active' : 'ended'}>
      <Text
        as="a"
        variant="caption"
        color={color}
        weight="semibold"
        href={`${ADMIN_PATHS.shops}/${encodeURIComponent(membership.shopId)}`}
        onClick={(event: MouseEvent) => onOpenShop(event, membership.shopId)}
      >
        {membership.shopName ?? membership.shopId}
      </Text>
      <Text variant="caption" color={color}>
        {membershipDetail(membership)}
      </Text>
      {!membership.active ? (
        <Text variant="caption" color="secondary">
          {`left ${formatAdminDate(membership.endedAt)}`}
        </Text>
      ) : null}
    </Inline>
  );
}

function ShopsCell({
  user,
  onOpenShop,
}: {
  user: AuditUserRow;
  onOpenShop: (event: MouseEvent, shopId: string) => void;
}) {
  if (user.shops.length === 0) {
    return (
      <Text variant="caption" color="secondary">
        —
      </Text>
    );
  }
  return (
    <Stack gap="xs">
      {user.legacyOnly ? <Badge variant="neutral">legacy</Badge> : null}
      {user.shops.map((membership) => (
        <MembershipLine
          key={`${membership.shopId}-${membership.joinedAt ?? ''}-${membership.endedAt ?? ''}`}
          membership={membership}
          onOpenShop={onOpenShop}
        />
      ))}
    </Stack>
  );
}

export function UsersAuditPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseUsersFilters(searchParams);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const query = useAuditUsersQuery(filters);
  const data = query.data;

  /** Any filter change goes back to the first page. */
  const change = (patch: Partial<AuditUsersFilters>) =>
    setSearchParams(toUsersSearchParams({ ...filters, ...patch, page: 0 }));

  const search = useDebouncedSearch(filters.q, (q) =>
    setSearchParams(toUsersSearchParams({ ...filters, q, page: 0 }), { replace: true }),
  );

  const onTile = (tile: Tile) => {
    if (!tile.patch) return;
    if (tile.isActive(filters)) {
      change(
        Object.fromEntries(
          Object.keys(tile.patch).map((key) => [key, null]),
        ) as Partial<AuditUsersFilters>,
      );
    } else {
      change(tile.patch);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const blob = await auditApi.exportUsers(filters);
      downloadCsv(blob, csvFileName('users', filters, todayIst()));
    } catch (error) {
      setExportError(adminErrorMessage(error, 'Could not export the users.'));
    } finally {
      setExporting(false);
    }
  };

  /** The detail page offers a way back to this exact list. */
  const open = (userId: string) =>
    navigate(`${ADMIN_PATHS.users}/${encodeURIComponent(userId)}`, {
      state: { fromSearch: location.search },
    });
  const onRowKey = (event: KeyboardEvent, userId: string) => {
    if (event.key === 'Enter' && event.target === event.currentTarget) open(userId);
  };
  const openShop = (event: MouseEvent, shopId: string) => {
    event.stopPropagation();
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    navigate(`${ADMIN_PATHS.shops}/${encodeURIComponent(shopId)}`);
  };

  const shopLabel =
    data?.entries
      .flatMap((entry) => entry.shops)
      .find((membership) => membership.shopId === filters.shopId)?.shopName ?? filters.shopId;

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title="Users"
        description="Every user account with its shops, roles and membership history."
        actions={
          <Button type="button" variant="outline" disabled={exporting} onClick={exportCsv}>
            Export CSV
          </Button>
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
          <Stack gap="sm">
            <Inline gap="md" flexWrap>
              <Input
                aria-label="Search users"
                placeholder="Name, phone, email or user id"
                value={search.value}
                onChange={(event) => search.onChange(event.target.value)}
              />
              <Select
                aria-label="Role"
                value={filters.role ?? ''}
                options={ROLE_OPTIONS}
                onChange={(event) =>
                  change({ role: (event.target.value || null) as AuditUserRole | null })
                }
              />
              <Select
                aria-label="Status"
                value={statusValue(filters.active)}
                options={STATUS_OPTIONS}
                onChange={(event) =>
                  change({ active: event.target.value ? event.target.value === 'active' : null })
                }
              />
              <Checkbox
                label="Multi-shop only"
                checked={filters.multiShop === true}
                onChange={(event) => change({ multiShop: event.target.checked ? true : null })}
              />
            </Inline>
            {filters.shopId ? (
              <Inline gap="sm">
                <Text variant="caption">{`Only ${shopLabel}`}</Text>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => change({ shopId: '' })}
                >
                  Clear shop
                </Button>
              </Inline>
            ) : null}
          </Stack>
        </CardBody>
      </Card>

      {query.isError ? (
        <Alert variant="danger">
          {adminErrorMessage(query.error, 'Could not load the users.')}
        </Alert>
      ) : null}
      {exportError ? <Alert variant="danger">{exportError}</Alert> : null}

      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Name</TableHeaderCell>
            <TableHeaderCell>Phone</TableHeaderCell>
            <TableHeaderCell>Email</TableHeaderCell>
            <TableHeaderCell>Shops (role · designation)</TableHeaderCell>
            <TableHeaderCell>Joined</TableHeaderCell>
            <TableHeaderCell>Last sign-in (recent only)</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {query.isLoading ? (
            <TableLoadingRow colSpan={COLUMNS} label="Loading users…" />
          ) : !data || data.entries.length === 0 ? (
            <TableEmptyRow colSpan={COLUMNS} message="No users match these filters." />
          ) : (
            data.entries.map((user) => (
              <TableRow
                key={user.userId}
                tabIndex={0}
                onClick={() => open(user.userId)}
                onKeyDown={(event) => onRowKey(event, user.userId)}
              >
                <TableCell>
                  <Text weight="semibold">{user.name ?? '—'}</Text>
                </TableCell>
                <TableCell>
                  {user.phone ? (
                    <PhoneLink phone={user.phone} role="user" />
                  ) : (
                    <Text variant="caption" color="secondary">
                      —
                    </Text>
                  )}
                </TableCell>
                <TableCell>
                  <Text variant="caption">{user.email ?? '—'}</Text>
                </TableCell>
                <TableCell>
                  <ShopsCell user={user} onOpenShop={openShop} />
                </TableCell>
                <TableCell>
                  <Text variant="caption">{formatAdminDate(user.createdAt)}</Text>
                </TableCell>
                <TableCell>
                  <Text variant="caption">{formatAdminDate(user.lastTokenIssuedAt)}</Text>
                </TableCell>
                <TableCell>
                  <Badge variant={user.active ? 'success' : 'neutral'}>
                    {user.active ? 'Active' : 'Inactive'}
                  </Badge>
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
          onPageChange={(page) => setSearchParams(toUsersSearchParams({ ...filters, page }))}
          pageSize={filters.size}
          pageSizeOptions={PAGE_SIZES}
          onPageSizeChange={(size) => change({ size })}
        />
      ) : null}
    </Stack>
  );
}
