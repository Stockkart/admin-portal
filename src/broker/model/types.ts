/** Broker API shapes, field for field from the Java DTOs. Money and percentages arrive ready to show. */

export type BrokerStatus = 'INVITED' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export interface BrokerKyc {
  address: string | null;
  qualification: string | null;
  aadhaarMasked: string | null;
  bankHolderName: string | null;
  bankName: string | null;
  bankAccountMasked: string | null;
  ifsc: string | null;
  submittedAt: string | null;
}

export interface BrokerResponse {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  status: BrokerStatus;
  statusReason: string | null;
  parentBrokerId: string | null;
  /** Depth in the broker tree: 0 top-level, 1 child, 2 sub-child. */
  level: number;
  withdrawalsBlocked: boolean;
  kyc: BrokerKyc | null;
  /** Only present when the invite email could not be sent: the person sends it themselves. */
  inviteLink?: string | null;
}

export interface BrokerLoginRequest {
  email: string;
  password: string;
}
export interface BrokerAcceptInviteRequest {
  token: string;
  password: string;
}
export interface BrokerResetPasswordRequest {
  token: string;
  newPassword: string;
}
export interface BrokerChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
export interface BrokerLoginResponse {
  token: string;
  expiresAt: string;
  broker: BrokerResponse;
}

export interface BrokerKycRequest {
  address: string;
  qualification: string;
  aadhaarNumber: string;
  bankHolderName: string;
  bankName: string;
  bankAccountNumber: string;
  ifsc: string;
}
export type BrokerBankRequest = Omit<
  BrokerKycRequest,
  'address' | 'qualification' | 'aadhaarNumber'
>;

/** Only the fields being changed are sent; the four bank fields go together or not at all. */
export type BrokerKycChangeRequest = Partial<BrokerKycRequest>;

export interface KycChangeResponse {
  id: string;
  brokerId: string;
  /** Set on the admin list only. */
  brokerName: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectReason: string | null;
  requestedAt: string;
  decidedAt: string | null;
  /** Requested values; null when that field is not part of the request. */
  address: string | null;
  qualification: string | null;
  aadhaarMasked: string | null;
  holderName: string | null;
  bankName: string | null;
  accountMasked: string | null;
  ifsc: string | null;
  currentAddress: string | null;
  currentQualification: string | null;
  currentAadhaarMasked: string | null;
  currentHolderName: string | null;
  currentBankName: string | null;
  currentAccountMasked: string | null;
  currentIfsc: string | null;
}

export interface BrokerTreeNode {
  id: string;
  name: string;
  status: BrokerStatus;
  parentBrokerId: string | null;
  childCount: number;
  subtreeCount: number;
  children: BrokerTreeNode[];
}

export interface BrokerInviteRequest {
  name: string;
  phone: string;
  email: string;
}

export interface PoolRule {
  marginPct: number;
  paymentBonusPct: number;
  trainingBonusPct: number;
}
export interface CommissionRule {
  marginCut: number;
  paymentCut: number;
  trainingCut: number;
}
export interface SellRight {
  planCode: string;
  maxDiscountPercent: number;
}
export interface BrokerRulesResponse {
  brokerId: string;
  poolRule: PoolRule | null;
  commissionRule: CommissionRule | null;
  sellRights: SellRight[];
  effectiveSellRights: SellRight[];
  updatedAt: string | null;
}

export interface BrokerNotice {
  id: string;
  text: string;
  createdAt: string;
  readAt: string | null;
}

export interface BrokerVoucherResponse {
  id: string;
  code: string;
  planCode: string;
  planName: string;
  type: string;
  value: number;
  maxRedemptions: number | null;
  reservedCount: number;
  redemptionCount: number;
  validFrom: string | null;
  validTo: string | null;
  active: boolean;
  note: string | null;
  createdAt: string;
}
export interface BrokerVoucherPreviewRequest {
  planCode: string;
  type: string;
  value: number;
}
export interface BrokerVoucherCreateRequest extends BrokerVoucherPreviewRequest {
  maxRedemptions: number | null;
  validFrom: string | null;
  validTo: string | null;
  note: string | null;
}
export interface BrokerVoucherPreviewResponse {
  planCode: string;
  planName: string;
  price: number;
  discount: number;
  priceAfter: number;
  maxDiscountPercent: number;
  maxDiscountAmount: number;
  withinRights: boolean;
  message: string | null;
}

export interface BrokerBalance {
  available: number;
  heldTraining: number;
  heldReview: number;
  reversedTotal: number;
  withdrawalPending: number;
  withdrawnTotal: number;
  debt: number;
}
export interface EarningRow {
  rowId: string;
  orderId: string;
  shopId: string;
  part: string;
  amount: number;
  status: string;
  createdAt: string;
}

export type WithdrawalStatus = 'OPEN' | 'PAID' | 'REJECTED';
export interface BankSnapshot {
  holderName: string;
  bankName: string;
  accountMasked: string;
  ifsc: string;
}
export interface BrokerWithdrawalResponse {
  id: string;
  brokerId: string;
  brokerName: string;
  amount: number;
  status: WithdrawalStatus;
  bankSnapshot: BankSnapshot | null;
  tdsPercent: number;
  tdsAmount: number;
  netPayable: number;
  utr: string | null;
  rejectReason: string | null;
  requestedAt: string;
  decidedAt: string | null;
}
