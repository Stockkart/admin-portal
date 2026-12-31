/**
 * Admin audit API shapes (/admin/audit/**). Every figure is computed by the API; the frontend only
 * shows it. Money is a plain number in rupees. Instants are ISO-8601 strings.
 */

export type ShopDisplayStatus =
  | 'TRIAL'
  | 'ACTIVE'
  | 'TRIAL_ENDED'
  | 'PLAN_EXPIRED'
  | 'CANCELLED'
  | 'NONE';

export type AuditKind = 'PLAN' | 'ADD_ON_ONLY' | 'UPGRADE' | 'GRANT' | 'LEGACY';
export type AuditTermTag = 'PAID' | 'GRANT' | 'REFUNDED';
export type AuditRefundSource = 'GATEWAY_REFUND' | 'GATEWAY_DISPUTE' | 'ADMIN';
export type AuditAddOnSource = 'ORDER' | 'ADMIN';
export type AuditRewardStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'CREDITING'
  | 'CREDITED'
  | 'VOID'
  | 'CLAWED_BACK';
export type AuditWalletSource =
  | 'REFERRAL_REWARD'
  | 'ORDER_RESERVATION'
  | 'RESERVATION_RELEASE'
  | 'ORDER_REDEMPTION'
  | 'MANUAL_ADJUSTMENT'
  | 'CLAWBACK'
  | 'ORDER_REFUND';
export type AuditUserRole = 'OWNER' | 'ADMIN' | 'MANAGER' | 'CASHIER' | 'WORKER' | 'SUPER_USER';
export type AuditMembershipFilter = 'OWNER' | 'INVITED' | 'NONE';
/** Stored plan order statuses the transaction list filters on. */
export type AuditOrderStatus =
  | 'CREATED'
  | 'PAYMENT_PENDING'
  | 'PAID'
  | 'FULFILLED'
  | 'PAYMENT_FAILED'
  | 'EXPIRED'
  | 'FULFILMENT_FAILED'
  | 'CANCELLED'
  | 'REFUNDED';

/** One page of any audit list. */
export interface AuditPage<TEntry> {
  entries: TEntry[];
  /** Zero-based. */
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface AuditAddOnRow {
  code: string;
  name: string;
  quantity: number;
  grantedQuantity: number;
  remainingCredits: number | null;
  /** Null when it never expires. */
  expiresAt: string | null;
  daysLeft: number | null;
  source: AuditAddOnSource;
  /** Set only on the shop detail. */
  active?: boolean;
  revokedAt?: string;
}

export interface AuditShopRow {
  shopId: string;
  shopName: string;
  shopState: string | null;
  /** The shop's business type; null when it has none saved. */
  verticalId?: string | null;
  shopPhone: string | null;
  shopEmail: string | null;
  ownerName: string | null;
  ownerPhone: string | null;
  ownerEmail: string | null;
  status: ShopDisplayStatus;
  planCode: string | null;
  planName: string | null;
  expiresAt: string | null;
  expiryMismatch: boolean;
  /** IST calendar days to expiry, negative when expired; null without an expiry. */
  daysLeft: number | null;
  lastPaidAt: string | null;
  lastPaidAmount: number | null;
  lifetimePaid: number;
  lifetimePaidCash: number;
  lifetimePaidWallet: number;
  walletAvailable: number;
  activeAddOns: AuditAddOnRow[];
}

export interface AuditShopsSummary {
  total: number;
  trial: number;
  activePaid: number;
  expiringIn7Days: number;
  expiringIn30Days: number;
  trialEnded: number;
  planExpired: number;
  expiryMismatch: number;
}

export interface AuditShopsPageResponse extends AuditPage<AuditShopRow> {
  summary: AuditShopsSummary;
}

export interface AuditTermRow {
  planCode: string | null;
  planName: string | null;
  termStartsAt: string | null;
  termEndsAt: string | null;
  amount: number | null;
  createdAt: string | null;
  refundedAt: string | null;
  paymentOrderId: string | null;
  tag: AuditTermTag;
}

export interface AuditReferredShop {
  refereeShopName: string | null;
  rewardAmount: number | null;
  status: AuditRewardStatus;
  createdAt: string | null;
  creditedAt: string | null;
}

export interface AuditReferralInfo {
  /** Name of the referring shop; null when none is resolved. */
  referredBy: string | null;
  referredShops: AuditReferredShop[];
}

export interface AuditWalletBalances {
  available: number;
  reserved: number;
  outstandingClawback: number;
}

export interface AuditShopDetailResponse {
  shop: AuditShopRow;
  /** Newest first. */
  subscriptionHistory: AuditTermRow[];
  allAddOns: AuditAddOnRow[];
  referral: AuditReferralInfo;
  wallet: AuditWalletBalances;
}

/** A plan payment order, or an order-less LEGACY / GRANT row (orderId null, transactionId set). */
export interface AuditTransactionRow {
  orderId: string | null;
  transactionId: string | null;
  createdAt: string | null;
  paidAt: string | null;
  shopId: string;
  shopName: string | null;
  kind: AuditKind;
  planName: string | null;
  itemSummary: string | null;
  subtotal: number | null;
  discountTotal: number | null;
  upgradeCredit: number | null;
  walletCredit: number | null;
  taxableAmount: number | null;
  gstAmount: number | null;
  gstEstimated: boolean | null;
  amount: number | null;
  refundedAmount: number | null;
  netAmount: number | null;
  status: string | null;
  latePayment: boolean;
  failureReason: string | null;
  receiptNumber: string | null;
  provider: string | null;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  paymentMethod: string | null;
  refundedAt: string | null;
  refundReason: string | null;
  refundSource: AuditRefundSource | null;
  /** When the shop agreed that all payments are final; null for orders placed before it was required. */
  termsAcceptedAt: string | null;
  termsVersion: string | null;
}

export interface AuditTransactionTotals {
  count: number;
  charged: number;
  taxable: number;
  gst: number;
  gstEstimatedRows: number;
  refunded: number;
  net: number;
  walletUsed: number;
  discounts: number;
  legacyCharged: number;
  legacyRefunded: number;
  grantCount: number;
  /** `paid` or `created`. */
  dateBy: string;
}

export interface AuditTransactionsPageResponse extends AuditPage<AuditTransactionRow> {
  totals: AuditTransactionTotals;
}

export interface AuditWalletReferral {
  refereeShopName: string | null;
  status: string;
}

export interface AuditWalletRow {
  entryId: string;
  referenceId: string | null;
  createdAt: string | null;
  shopId: string;
  shopName: string | null;
  source: AuditWalletSource;
  sourceId: string | null;
  amount: number;
  availableDelta: number;
  reservedDelta: number;
  outstandingDelta: number;
  availableAfter: number;
  reservedAfter: number;
  outstandingAfter: number;
  note: string | null;
  createdByUserId: string | null;
  linkedOrderId: string | null;
  referral: AuditWalletReferral | null;
}

/** Revenue MIS wallet buckets over the whole filtered set. */
export interface AuditWalletTotals {
  rewardsCredited: number;
  spentOnOrders: number;
  refundedToWallet: number;
  clawedBack: number;
  manualAdjustmentsNet: number;
  outstandingLiability: number;
  unrecoveredClawback: number;
}

export interface AuditWalletPageResponse extends AuditPage<AuditWalletRow> {
  totals: AuditWalletTotals;
}

export interface AuditMembershipRow {
  shopId: string;
  shopName: string | null;
  shopState: string | null;
  role: AuditUserRole;
  /** OWNER or INVITED; null for the entry built from a legacy account. */
  relationship: string | null;
  active: boolean;
  joinedAt: string | null;
  endedAt: string | null;
  hrDesignation: string | null;
  hrEmployeeCode: string | null;
  customPermissions: boolean;
}

export interface AuditUserRow {
  userId: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  active: boolean;
  inviteAccepted: boolean;
  createdAt: string | null;
  lastTokenIssuedAt: string | null;
  legacyOnly: boolean;
  shops: AuditMembershipRow[];
}

export interface AuditUsersSummary {
  totalUsers: number;
  active: number;
  inactive: number;
  byRole: Record<AuditUserRole, number>;
  owners: number;
  multiShopUsers: number;
  usersWithoutShop: number;
  pendingInvites: number;
}

export interface AuditUsersPageResponse extends AuditPage<AuditUserRow> {
  summary: AuditUsersSummary;
}

export interface AuditInvitation {
  invitationId: string;
  shopId: string;
  shopName: string | null;
  inviterUserId: string | null;
  inviterName: string | null;
  inviteeUserId: string | null;
  inviteeEmail: string | null;
  inviteeName: string | null;
  role: AuditUserRole;
  status: string;
  createdAt: string | null;
  expiresAt: string | null;
  acceptedAt: string | null;
  rejectedAt: string | null;
}

export interface AuditJoinRequest {
  requestId: string;
  shopId: string;
  shopName: string | null;
  userId: string;
  userEmail: string | null;
  userName: string | null;
  requestedRole: string | null;
  status: string;
  message: string | null;
  createdAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
}

export interface AuditUserDetailResponse {
  user: AuditUserRow;
  pendingInvitations: AuditInvitation[];
  pendingJoinRequests: AuditJoinRequest[];
}

/** URL-backed filters of each list. Null means "not set". */
export type AuditShopSort = 'expiresAt' | 'name' | 'lastPaidAt';
export type AuditUserSort = 'createdAt' | 'name';
export type AuditDateBy = 'paid' | 'created';

export interface AuditShopsFilters {
  q: string;
  status: ShopDisplayStatus | null;
  expiringWithinDays: number | null;
  planCode: string;
  hasAddOns: boolean | null;
  includeInactive: boolean;
  sort: AuditShopSort;
  page: number;
  size: number;
}

export interface AuditTransactionsFilters {
  dateBy: AuditDateBy;
  /** IST day, inclusive. Null with `to` null means a shop's whole history. */
  from: string | null;
  to: string | null;
  status: AuditOrderStatus | null;
  refunded: boolean | null;
  shopId: string;
  kind: AuditKind | null;
  q: string;
  page: number;
  size: number;
}

export interface AuditWalletFilters {
  from: string | null;
  to: string | null;
  shopId: string;
  source: AuditWalletSource | null;
  q: string;
  page: number;
  size: number;
}

export interface AuditUsersFilters {
  q: string;
  role: AuditUserRole | null;
  shopId: string;
  active: boolean | null;
  membership: AuditMembershipFilter | null;
  multiShop: boolean | null;
  sort: AuditUserSort;
  page: number;
  size: number;
}
