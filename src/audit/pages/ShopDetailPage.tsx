import { useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import {
  Alert,
  Badge,
  Box,
  Card,
  CardBody,
  Inline,
  PageHeader,
  PaginationBar,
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
  AuditAddOnRow,
  AuditDateBy,
  AuditTermTag,
  AuditTransactionsFilters,
  AuditUsersFilters,
  AuditWalletFilters,
  AuditWalletSource,
  ShopDisplayStatus,
} from '@inventory-platform/audit/types';
import { isApiError } from '@inventory-platform/api-client';
import { ADMIN_PATHS } from '../../admin/session/adminGuard';
import { adminErrorMessage, formatAdminDate } from '../../plan-admin/admin/format';
import { formatRupees } from '../../plan-admin/ui/planPricing';
import {
  useAuditShopDetailQuery,
  useAuditTransactionsQuery,
  useAuditUsersQuery,
  useAuditWalletQuery,
} from '../queries/hooks';
import { isPlainLeftClick } from '../ui/isPlainLeftClick';
import { membershipDetail } from '../ui/membershipText';
import { PhoneLink } from '../ui/PhoneLink';

const STATUS_LABELS: Record<ShopDisplayStatus, string> = {
  TRIAL: 'Trial',
  ACTIVE: 'Active',
  TRIAL_ENDED: 'Trial ended',
  PLAN_EXPIRED: 'Plan expired',
  CANCELLED: 'Cancelled',
  NONE: 'No plan',
};

const STATUS_VARIANTS: Record<ShopDisplayStatus, BadgeVariant> = {
  TRIAL: 'info',
  ACTIVE: 'success',
  TRIAL_ENDED: 'warning',
  PLAN_EXPIRED: 'danger',
  CANCELLED: 'neutral',
  NONE: 'neutral',
};

const TAG_VARIANTS: Record<AuditTermTag, BadgeVariant> = {
  PAID: 'success',
  GRANT: 'neutral',
  REFUNDED: 'warning',
};

const WALLET_SOURCE_LABELS: Record<AuditWalletSource, string> = {
  REFERRAL_REWARD: 'Referral reward',
  ORDER_RESERVATION: 'Order reservation',
  RESERVATION_RELEASE: 'Reservation release',
  ORDER_REDEMPTION: 'Order redemption',
  MANUAL_ADJUSTMENT: 'Manual adjustment',
  CLAWBACK: 'Clawback',
  ORDER_REFUND: 'Order refund',
};

/** Orders, wallet and users are paged inside their section; the URL is not touched. */
const SECTION_PAGE_SIZE = 10;
const DATE_BY: AuditDateBy = 'created';

const money = (amount: number | null) => (amount === null ? '—' : formatRupees(amount));

function Dash() {
  return (
    <Text variant="caption" color="secondary">
      —
    </Text>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Box as="section" aria-label={title}>
      <Card>
        <CardBody>
          <Stack gap="sm">
            <Inline gap="md" flexWrap>
              <Text weight="semibold">{title}</Text>
              {action}
            </Inline>
            {children}
          </Stack>
        </CardBody>
      </Card>
    </Box>
  );
}

/** A link into an existing page: a plain left click navigates in-app, other clicks keep the browser's behaviour. */
function InternalLink({ to, children }: { to: string; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <Text
      as="a"
      variant="caption"
      href={to}
      onClick={(event: MouseEvent) => {
        if (!isPlainLeftClick(event)) return;
        event.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </Text>
  );
}

function AddOnLine({ addOn }: { addOn: AuditAddOnRow }) {
  const active = addOn.active !== false;
  const credits =
    addOn.remainingCredits != null
      ? `${addOn.remainingCredits} of ${addOn.grantedQuantity} left`
      : `×${addOn.quantity}`;
  return (
    <Inline gap="sm" flexWrap data-active={active ? 'true' : 'false'}>
      <Text
        weight="semibold"
        color={active ? 'primary' : 'muted'}
        {...(active ? {} : { 'data-muted-text': true })}
      >
        {addOn.name}
      </Text>
      <Text variant="caption" color={active ? 'primary' : 'muted'}>
        {credits}
      </Text>
      <Text variant="caption" color={active ? 'secondary' : 'muted'}>
        {`${addOn.source === 'ADMIN' ? 'granted' : 'bought'} · ${
          addOn.expiresAt ? `expires ${formatAdminDate(addOn.expiresAt)}` : 'no expiry'
        }`}
      </Text>
      {addOn.revokedAt ? (
        <Badge variant="neutral">{`Revoked ${formatAdminDate(addOn.revokedAt)}`}</Badge>
      ) : !active ? (
        <Badge variant="neutral">Inactive</Badge>
      ) : null}
    </Inline>
  );
}

function OrdersSection({ shopId }: { shopId: string }) {
  const [page, setPage] = useState(0);
  // No from/to: with a shop and no dates the API returns the shop's whole history.
  const filters: AuditTransactionsFilters = {
    dateBy: DATE_BY,
    from: null,
    to: null,
    status: null,
    refunded: null,
    shopId,
    kind: null,
    q: '',
    page,
    size: SECTION_PAGE_SIZE,
  };
  const query = useAuditTransactionsQuery(filters);
  const data = query.data;
  return (
    <Section
      title="Orders"
      action={
        <InternalLink to={`${ADMIN_PATHS.transactions}?shopId=${encodeURIComponent(shopId)}`}>
          View all in Transactions
        </InternalLink>
      }
    >
      {query.isError ? (
        <Alert variant="danger">{adminErrorMessage(query.error, 'Could not load orders.')}</Alert>
      ) : null}
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Created</TableHeaderCell>
            <TableHeaderCell>Kind</TableHeaderCell>
            <TableHeaderCell>Items</TableHeaderCell>
            <TableHeaderCell>Charged</TableHeaderCell>
            <TableHeaderCell>Refunded</TableHeaderCell>
            <TableHeaderCell>Net</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {query.isLoading ? (
            <TableLoadingRow colSpan={7} label="Loading orders…" />
          ) : !data || data.entries.length === 0 ? (
            <TableEmptyRow colSpan={7} message="No orders for this shop." />
          ) : (
            data.entries.map((row) => {
              const muted = row.kind === 'GRANT';
              const color = muted ? 'muted' : 'primary';
              return (
                <TableRow
                  key={row.orderId ?? row.transactionId ?? `${row.createdAt ?? ''}`}
                  data-muted={muted ? 'true' : undefined}
                >
                  <TableCell>
                    <Text variant="caption" color={color}>
                      {formatAdminDate(row.createdAt)}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text variant="caption" color={color}>
                      {row.kind}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text variant="caption" color={color}>
                      {row.itemSummary ?? row.planName ?? '—'}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text variant="caption" color={color}>
                      {money(row.amount)}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text variant="caption" color={color}>
                      {money(row.refundedAmount)}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text variant="caption" color={color}>
                      {money(row.netAmount)}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Text variant="caption" color={color}>
                      {row.status ?? '—'}
                    </Text>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
      {data ? (
        <PaginationBar
          page={page}
          totalPages={data.totalPages}
          totalItems={data.totalItems}
          disabled={query.isFetching}
          onPageChange={setPage}
        />
      ) : null}
    </Section>
  );
}

function WalletSection({ shopId }: { shopId: string }) {
  const [page, setPage] = useState(0);
  const filters: AuditWalletFilters = {
    from: null,
    to: null,
    shopId,
    source: null,
    q: '',
    page,
    size: SECTION_PAGE_SIZE,
  };
  const query = useAuditWalletQuery(filters);
  const data = query.data;
  return (
    <Section
      title="Wallet ledger"
      action={
        <InternalLink to={`${ADMIN_PATHS.wallet}?shopId=${encodeURIComponent(shopId)}`}>
          View all in Wallet
        </InternalLink>
      }
    >
      {query.isError ? (
        <Alert variant="danger">
          {adminErrorMessage(query.error, 'Could not load the wallet ledger.')}
        </Alert>
      ) : null}
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Date</TableHeaderCell>
            <TableHeaderCell>Type</TableHeaderCell>
            <TableHeaderCell>Amount</TableHeaderCell>
            <TableHeaderCell>Available after</TableHeaderCell>
            <TableHeaderCell>Note</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {query.isLoading ? (
            <TableLoadingRow colSpan={5} label="Loading wallet ledger…" />
          ) : !data || data.entries.length === 0 ? (
            <TableEmptyRow colSpan={5} message="No wallet entries for this shop." />
          ) : (
            data.entries.map((row) => (
              <TableRow key={row.entryId}>
                <TableCell>
                  <Text variant="caption">{formatAdminDate(row.createdAt)}</Text>
                </TableCell>
                <TableCell>
                  <Text variant="caption">{WALLET_SOURCE_LABELS[row.source] ?? row.source}</Text>
                </TableCell>
                <TableCell>
                  <Text variant="caption" color={row.amount < 0 ? 'danger' : 'primary'}>
                    {formatRupees(row.amount)}
                  </Text>
                </TableCell>
                <TableCell>
                  <Text variant="caption">{formatRupees(row.availableAfter)}</Text>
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
          page={page}
          totalPages={data.totalPages}
          totalItems={data.totalItems}
          disabled={query.isFetching}
          onPageChange={setPage}
        />
      ) : null}
    </Section>
  );
}

function UsersSection({ shopId }: { shopId: string }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const filters: AuditUsersFilters = {
    q: '',
    role: null,
    shopId,
    active: null,
    membership: null,
    multiShop: null,
    sort: 'createdAt',
    page,
    size: SECTION_PAGE_SIZE,
  };
  const query = useAuditUsersQuery(filters);
  const data = query.data;
  return (
    <Section
      title="Users"
      action={
        <InternalLink to={`${ADMIN_PATHS.users}?shopId=${encodeURIComponent(shopId)}`}>
          View all in Users
        </InternalLink>
      }
    >
      {query.isError ? (
        <Alert variant="danger">{adminErrorMessage(query.error, 'Could not load users.')}</Alert>
      ) : null}
      {query.isLoading ? <Text color="secondary">Loading users…</Text> : null}
      {data && data.entries.length === 0 ? <Dash /> : null}
      {data?.entries.map((user) => {
        const membership = user.shops.find((entry) => entry.shopId === shopId);
        const href = `${ADMIN_PATHS.users}/${encodeURIComponent(user.userId)}`;
        return (
          <Inline key={user.userId} gap="sm" flexWrap>
            <Text
              as="a"
              weight="semibold"
              href={href}
              onClick={(event: MouseEvent) => {
                if (!isPlainLeftClick(event)) return;
                event.preventDefault();
                navigate(href);
              }}
            >
              {user.name ?? user.userId}
            </Text>
            {user.phone ? <PhoneLink phone={user.phone} role="user" /> : null}
            {membership ? (
              <Text variant="caption" color={membership.active ? 'primary' : 'secondary'}>
                {membershipDetail(membership)}
              </Text>
            ) : null}
          </Inline>
        );
      })}
      {data ? (
        <PaginationBar
          page={page}
          totalPages={data.totalPages}
          totalItems={data.totalItems}
          disabled={query.isFetching}
          onPageChange={setPage}
        />
      ) : null}
    </Section>
  );
}

export function ShopDetailPage() {
  const { shopId } = useParams();
  const location = useLocation();
  const query = useAuditShopDetailQuery(shopId ?? null);
  const data = query.data;

  const fromSearch = (location.state as { fromSearch?: string } | null)?.fromSearch ?? '';
  const backLink = (
    <Link to={`${ADMIN_PATHS.shops}${fromSearch}`}>
      <Text as="span" variant="caption">
        ← Back to shops
      </Text>
    </Link>
  );

  if (query.isError && isApiError(query.error) && query.error.status === 404) {
    return (
      <Stack gap="md" width="full" maxWidth="xl" mx="auto">
        {backLink}
        <Alert variant="warning">Shop not found</Alert>
      </Stack>
    );
  }

  if (query.isError) {
    return (
      <Stack gap="md" width="full" maxWidth="xl" mx="auto">
        {backLink}
        <Alert variant="danger">{adminErrorMessage(query.error, 'Could not load the shop.')}</Alert>
      </Stack>
    );
  }

  if (!data || !shopId) {
    return (
      <Stack gap="md" width="full" maxWidth="xl" mx="auto">
        {backLink}
        <Text color="secondary">Loading shop…</Text>
      </Stack>
    );
  }

  const { shop, subscriptionHistory, allAddOns, referral, wallet } = data;
  const ownerPhone = shop.ownerPhone && shop.ownerPhone !== shop.shopPhone ? shop.ownerPhone : null;
  const ownerEmail = shop.ownerEmail && shop.ownerEmail !== shop.shopEmail ? shop.ownerEmail : null;

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      {backLink}
      <PageHeader title={shop.shopName} description={shop.shopState ?? undefined} />

      <Section title="Overview">
        <Inline gap="sm" flexWrap>
          <Badge variant={STATUS_VARIANTS[shop.status]}>{STATUS_LABELS[shop.status]}</Badge>
          <Text variant="caption">
            {`${shop.planName ?? shop.planCode ?? 'No plan'} · expires ${formatAdminDate(
              shop.expiresAt,
            )}${shop.daysLeft != null ? ` · ${shop.daysLeft} days left` : ''}`}
          </Text>
          {shop.expiryMismatch ? <Badge variant="warning">Date mismatch</Badge> : null}
        </Inline>
        <Stack gap="xs">
          {shop.shopPhone ? <PhoneLink phone={shop.shopPhone} role="shop" /> : null}
          {ownerPhone ? <PhoneLink phone={ownerPhone} role="owner" /> : null}
          {shop.shopEmail ? <Text variant="caption">{shop.shopEmail}</Text> : null}
          {ownerEmail ? <Text variant="caption">{`${ownerEmail} (owner)`}</Text> : null}
          {shop.ownerName ? (
            <Text variant="caption" color="secondary">{`Owner: ${shop.ownerName}`}</Text>
          ) : null}
        </Stack>
        <Text variant="caption">
          {`Lifetime paid ${formatRupees(shop.lifetimePaid)} (cash ${formatRupees(
            shop.lifetimePaidCash,
          )}, wallet ${formatRupees(shop.lifetimePaidWallet)}) · last paid ${formatAdminDate(
            shop.lastPaidAt,
          )}${shop.lastPaidAmount != null ? ` ${formatRupees(shop.lastPaidAmount)}` : ''}`}
        </Text>
        <Text variant="caption">
          {`Wallet available ${formatRupees(wallet.available)} · reserved ${formatRupees(
            wallet.reserved,
          )} · outstanding clawback ${formatRupees(wallet.outstandingClawback)}`}
        </Text>
        <Inline gap="md" flexWrap>
          <InternalLink to={ADMIN_PATHS.referrals}>Adjust wallet</InternalLink>
          <InternalLink to={ADMIN_PATHS.catalogue}>Grant plan or add-ons</InternalLink>
        </Inline>
      </Section>

      <Section title="Subscription history">
        {subscriptionHistory.length === 0 ? (
          <Dash />
        ) : (
          subscriptionHistory.map((term) => (
            <Inline
              key={`${term.paymentOrderId ?? ''}-${term.createdAt ?? ''}-${
                term.termStartsAt ?? ''
              }`}
              gap="sm"
              flexWrap
              data-muted={term.tag === 'GRANT' ? 'true' : undefined}
            >
              <Badge variant={TAG_VARIANTS[term.tag]}>{term.tag}</Badge>
              <Text variant="caption" color={term.tag === 'GRANT' ? 'muted' : 'primary'}>
                {`${term.planName ?? term.planCode ?? '—'} · ${formatAdminDate(
                  term.termStartsAt,
                )} to ${formatAdminDate(term.termEndsAt)} · ${money(term.amount)}`}
              </Text>
              {term.refundedAt ? (
                <Text variant="caption" color="secondary">
                  {`refunded ${formatAdminDate(term.refundedAt)}`}
                </Text>
              ) : null}
            </Inline>
          ))
        )}
      </Section>

      <Section title="Add-ons">
        {allAddOns.length === 0 ? (
          <Dash />
        ) : (
          allAddOns.map((addOn, index) => (
            <AddOnLine key={`${addOn.code}-${addOn.expiresAt ?? ''}-${index}`} addOn={addOn} />
          ))
        )}
      </Section>

      <UsersSection shopId={shopId} />
      <OrdersSection shopId={shopId} />
      <WalletSection shopId={shopId} />

      <Section title="Referrals">
        <Inline gap="xs">
          <Text variant="caption" color="secondary">
            Referred by
          </Text>
          <Text weight="semibold">{referral.referredBy ?? '—'}</Text>
        </Inline>
        {referral.referredShops.length === 0 ? (
          <Dash />
        ) : (
          referral.referredShops.map((referee, index) => (
            <Inline key={`${referee.refereeShopName ?? ''}-${index}`} gap="sm" flexWrap>
              <Text weight="semibold">{referee.refereeShopName ?? '—'}</Text>
              <Badge variant="neutral">{referee.status}</Badge>
              <Text variant="caption" color="secondary">
                {`${
                  referee.rewardAmount != null ? formatRupees(referee.rewardAmount) : '—'
                } · created ${formatAdminDate(referee.createdAt)} · credited ${formatAdminDate(
                  referee.creditedAt,
                )}`}
              </Text>
            </Inline>
          ))
        )}
        <Text variant="caption" color="secondary">
          Only referees with a reward are listed; a referee who never paid does not appear here.
        </Text>
      </Section>
    </Stack>
  );
}
