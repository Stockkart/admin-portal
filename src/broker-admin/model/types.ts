import type {
  KycChangeResponse,
  BrokerResponse,
  BrokerRulesResponse,
  BrokerStatus,
  BrokerTreeNode,
  BrokerWithdrawalResponse,
  CommissionRule,
  PoolRule,
  SellRight,
} from '../../broker/model/types';

export type {
  KycChangeResponse,
  BrokerResponse,
  BrokerRulesResponse,
  BrokerStatus,
  BrokerTreeNode,
  BrokerWithdrawalResponse,
  CommissionRule,
  PoolRule,
  SellRight,
};

export interface AdminInviteRequest {
  name: string;
  phone: string;
  email: string;
}

export interface KycReveal {
  aadhaarNumber: string;
  bankAccountNumber: string;
}

export interface MoveRequest {
  newParentBrokerId: string | null;
  commissionRule: CommissionRule | null;
  poolRule: PoolRule | null;
  reason: string;
}

export interface NarrowedRight {
  brokerId: string;
  planCode: string;
  oldMax: number;
  newMax: number;
  removed: boolean;
}
/** One sale of a plan under a pool rule, as the API worked it out (amounts null when message is set). */
export interface PoolPreviewResponse {
  planCode: string;
  planName: string;
  shopPays: number;
  basePrice: number | null;
  gstRatePercent: number | null;
  saleExGst: number | null;
  baseExGst: number | null;
  /** The sale above the base price, both before GST: what Margin % is taken of. */
  aboveBase: number | null;
  margin: number | null;
  payment: number | null;
  training: number | null;
  total: number | null;
  message: string | null;
}

/** A sell right's maximum discount worked out on one plan, GST included (amounts null when message is set). */
export interface SellRightPreviewResponse {
  planCode: string;
  planName: string;
  price: number | null;
  basePrice: number | null;
  /** The most a voucher may take off this plan (price minus base price): what 100% means. */
  maxAmount: number | null;
  discount: number | null;
  priceAfter: number | null;
  message: string | null;
}

export interface MovePreview {
  brokersMoved: number;
  narrowedRights: NarrowedRight[];
}

export interface RuleChange {
  id: string;
  actorType: string;
  actorId: string;
  field: string;
  oldValueJson: string | null;
  newValueJson: string | null;
  at: string;
}

export interface LedgerRow {
  id: string;
  orderId: string;
  shopId: string;
  brokerId: string;
  part: string;
  kind: string;
  amount: number;
  refRowId: string | null;
  step: string | null;
  state: string;
  note: string | null;
  snapshot: unknown;
  createdAt: string;
  createdByType: string;
  createdById: string | null;
}

/** A sale or training order waiting for a decision, with the ledger rows it holds. */
export interface PendingOrder {
  orderId: string;
  shopId: string;
  createdAt: string;
  totalAmount: number;
  rows: LedgerRow[];
}

export interface PayWithdrawalRequest {
  utr: string;
  note: string;
}
