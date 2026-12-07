import type {
  AuditDateBy,
  AuditKind,
  AuditMembershipFilter,
  AuditOrderStatus,
  AuditShopSort,
  AuditShopsFilters,
  AuditTransactionsFilters,
  AuditUserRole,
  AuditUserSort,
  AuditUsersFilters,
  AuditWalletFilters,
  AuditWalletSource,
  ShopDisplayStatus,
} from '@inventory-platform/audit/types';

/** Paging and range limits of the audit API (AuditQueryValidator). */
export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;
/** The page sizes the list pages offer. */
export const PAGE_SIZES = [25, 50, 100] as const;
export const MAX_EXPIRING_DAYS = 366;
/** Default range of the dated lists: 30 IST days ending today, both ends included. */
export const DEFAULT_RANGE_DAYS = 30;

const SHOP_STATUSES: readonly ShopDisplayStatus[] = [
  'TRIAL',
  'ACTIVE',
  'TRIAL_ENDED',
  'PLAN_EXPIRED',
  'CANCELLED',
  'NONE',
];
const SHOP_SORTS: readonly AuditShopSort[] = ['expiresAt', 'name', 'lastPaidAt'];
const ORDER_STATUSES: readonly AuditOrderStatus[] = [
  'CREATED',
  'PAYMENT_PENDING',
  'PAID',
  'FULFILLED',
  'PAYMENT_FAILED',
  'EXPIRED',
  'FULFILMENT_FAILED',
  'CANCELLED',
  'REFUNDED',
];
const KINDS: readonly AuditKind[] = ['PLAN', 'ADD_ON_ONLY', 'UPGRADE', 'GRANT', 'LEGACY'];
const DATE_BYS: readonly AuditDateBy[] = ['paid', 'created'];
const WALLET_SOURCES: readonly AuditWalletSource[] = [
  'REFERRAL_REWARD',
  'ORDER_RESERVATION',
  'RESERVATION_RELEASE',
  'ORDER_REDEMPTION',
  'MANUAL_ADJUSTMENT',
  'CLAWBACK',
  'ORDER_REFUND',
];
const USER_ROLES: readonly AuditUserRole[] = [
  'OWNER',
  'ADMIN',
  'MANAGER',
  'CASHIER',
  'WORKER',
  'SUPER_USER',
];
const MEMBERSHIPS: readonly AuditMembershipFilter[] = ['OWNER', 'INVITED', 'NONE'];
const USER_SORTS: readonly AuditUserSort[] = ['createdAt', 'name'];

/** Returns the value when it is one of the allowed ones, else null (so the default applies). */
function oneOf<T extends string>(allowed: readonly T[], value: string | null): T | null {
  return allowed.find((item) => item === value) ?? null;
}

function text(params: URLSearchParams, key: string): string {
  return params.get(key)?.trim() ?? '';
}

function bool(params: URLSearchParams, key: string): boolean | null {
  const value = params.get(key);
  return value === 'true' ? true : value === 'false' ? false : null;
}

function wholeNumber(value: string | null): number | null {
  return value !== null && /^\d+$/.test(value) ? Number(value) : null;
}

function pageOf(params: URLSearchParams): number {
  return wholeNumber(params.get('page')) ?? 0;
}

function sizeOf(params: URLSearchParams): number {
  const size = wholeNumber(params.get('size'));
  if (size === null || size < 1) return DEFAULT_PAGE_SIZE;
  return Math.min(size, MAX_PAGE_SIZE);
}

/** An IST day `YYYY-MM-DD` that exists on the calendar, else null. */
function dayOf(value: string | null): string | null {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : value;
}

function shiftDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The IST calendar day of an instant. The caller supplies the instant, so tests stay deterministic. */
export function istDay(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** The range the API uses when none is given: to = today, from = to - 29 days. */
export function defaultRange(today: string): { from: string; to: string } {
  return { from: shiftDays(today, -(DEFAULT_RANGE_DAYS - 1)), to: today };
}

/**
 * Resolves the dates like the API: a shop with no dates keeps its whole history (null, null);
 * otherwise a missing `to` is today and a missing `from` is 29 days before `to`.
 */
function rangeOf(
  params: URLSearchParams,
  shopId: string,
  today: string,
): { from: string | null; to: string | null } {
  const from = dayOf(params.get('from'));
  const to = dayOf(params.get('to'));
  if (shopId && from === null && to === null) return { from: null, to: null };
  const end = to ?? today;
  return { from: from ?? shiftDays(end, -(DEFAULT_RANGE_DAYS - 1)), to: end };
}

/** Whether the range is the default one, which the URL leaves out (unless a shop would then mean "all dates"). */
function isDefaultRange(
  filters: { from: string | null; to: string | null; shopId: string },
  today: string,
): boolean {
  const def = defaultRange(today);
  return !filters.shopId && filters.from === def.from && filters.to === def.to;
}

type Entries = Record<string, string | number | boolean | null | undefined>;

function build(entries: Entries): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    if (value === null || value === undefined || value === '') continue;
    params.set(key, String(value));
  }
  return params;
}

/** Keeps the page and size out when they are the defaults. */
function paging(page: number, size: number): Entries {
  return {
    page: page === 0 ? null : page,
    size: size === DEFAULT_PAGE_SIZE ? null : size,
  };
}

// ---- Shops ----

export function parseShopsFilters(params: URLSearchParams): AuditShopsFilters {
  const days = wholeNumber(params.get('expiringWithinDays'));
  return {
    q: text(params, 'q'),
    status: oneOf(SHOP_STATUSES, params.get('status')),
    expiringWithinDays: days !== null && days >= 1 && days <= MAX_EXPIRING_DAYS ? days : null,
    planCode: text(params, 'planCode'),
    hasAddOns: bool(params, 'hasAddOns'),
    includeInactive: bool(params, 'includeInactive') === true,
    sort: oneOf(SHOP_SORTS, params.get('sort')) ?? 'expiresAt',
    page: pageOf(params),
    size: sizeOf(params),
  };
}

function shopsEntries(f: AuditShopsFilters): Entries {
  return {
    q: f.q,
    status: f.status,
    expiringWithinDays: f.expiringWithinDays,
    planCode: f.planCode,
    hasAddOns: f.hasAddOns,
    includeInactive: f.includeInactive ? true : null,
    sort: f.sort === 'expiresAt' ? null : f.sort,
  };
}

/** The URL form: defaults left out. */
export function toShopsSearchParams(f: AuditShopsFilters): URLSearchParams {
  return build({ ...shopsEntries(f), ...paging(f.page, f.size) });
}

/** The API query of the list. */
export function toShopsApiParams(f: AuditShopsFilters): Record<string, string> {
  return apiParams({ ...shopsEntries(f), sort: f.sort, page: f.page, size: f.size });
}

/** The API query of the CSV export: the same filters, no paging. */
export function toShopsExportParams(f: AuditShopsFilters): Record<string, string> {
  return apiParams({ ...shopsEntries(f), sort: f.sort });
}

// ---- Transactions ----

export function parseTransactionsFilters(
  params: URLSearchParams,
  today: string,
): AuditTransactionsFilters {
  const shopId = text(params, 'shopId');
  return {
    dateBy: oneOf(DATE_BYS, params.get('dateBy')) ?? 'paid',
    ...rangeOf(params, shopId, today),
    status: oneOf(ORDER_STATUSES, params.get('status')),
    refunded: bool(params, 'refunded'),
    shopId,
    kind: oneOf(KINDS, params.get('kind')),
    q: text(params, 'q'),
    page: pageOf(params),
    size: sizeOf(params),
  };
}

function transactionsEntries(f: AuditTransactionsFilters): Entries {
  return {
    dateBy: f.dateBy,
    from: f.from,
    to: f.to,
    status: f.status,
    refunded: f.refunded,
    shopId: f.shopId,
    kind: f.kind,
    q: f.q,
  };
}

/** The URL form: page 0, size 25, dateBy `paid` and the default range (for `today`) are left out. */
export function toTransactionsSearchParams(
  f: AuditTransactionsFilters,
  today: string,
): URLSearchParams {
  const entries = transactionsEntries(f);
  if (f.dateBy === 'paid') entries.dateBy = null;
  if (isDefaultRange(f, today)) {
    entries.from = null;
    entries.to = null;
  }
  return build({ ...entries, ...paging(f.page, f.size) });
}

export function toTransactionsApiParams(f: AuditTransactionsFilters): Record<string, string> {
  return apiParams({ ...transactionsEntries(f), page: f.page, size: f.size });
}

export function toTransactionsExportParams(f: AuditTransactionsFilters): Record<string, string> {
  return apiParams(transactionsEntries(f));
}

// ---- Wallet ----

export function parseWalletFilters(params: URLSearchParams, today: string): AuditWalletFilters {
  const shopId = text(params, 'shopId');
  return {
    ...rangeOf(params, shopId, today),
    shopId,
    source: oneOf(WALLET_SOURCES, params.get('source')),
    q: text(params, 'q'),
    page: pageOf(params),
    size: sizeOf(params),
  };
}

function walletEntries(f: AuditWalletFilters): Entries {
  return { from: f.from, to: f.to, shopId: f.shopId, source: f.source, q: f.q };
}

export function toWalletSearchParams(f: AuditWalletFilters, today: string): URLSearchParams {
  const entries = walletEntries(f);
  if (isDefaultRange(f, today)) {
    entries.from = null;
    entries.to = null;
  }
  return build({ ...entries, ...paging(f.page, f.size) });
}

export function toWalletApiParams(f: AuditWalletFilters): Record<string, string> {
  return apiParams({ ...walletEntries(f), page: f.page, size: f.size });
}

export function toWalletExportParams(f: AuditWalletFilters): Record<string, string> {
  return apiParams(walletEntries(f));
}

// ---- Users ----

export function parseUsersFilters(params: URLSearchParams): AuditUsersFilters {
  return {
    q: text(params, 'q'),
    role: oneOf(USER_ROLES, params.get('role')),
    shopId: text(params, 'shopId'),
    active: bool(params, 'active'),
    membership: oneOf(MEMBERSHIPS, params.get('membership')),
    multiShop: bool(params, 'multiShop'),
    sort: oneOf(USER_SORTS, params.get('sort')) ?? 'createdAt',
    page: pageOf(params),
    size: sizeOf(params),
  };
}

function usersEntries(f: AuditUsersFilters): Entries {
  return {
    q: f.q,
    role: f.role,
    shopId: f.shopId,
    active: f.active,
    membership: f.membership,
    multiShop: f.multiShop,
    sort: f.sort === 'createdAt' ? null : f.sort,
  };
}

export function toUsersSearchParams(f: AuditUsersFilters): URLSearchParams {
  return build({ ...usersEntries(f), ...paging(f.page, f.size) });
}

export function toUsersApiParams(f: AuditUsersFilters): Record<string, string> {
  return apiParams({ ...usersEntries(f), sort: f.sort, page: f.page, size: f.size });
}

export function toUsersExportParams(f: AuditUsersFilters): Record<string, string> {
  return apiParams({ ...usersEntries(f), sort: f.sort });
}

function apiParams(entries: Entries): Record<string, string> {
  return Object.fromEntries(build(entries).entries());
}
