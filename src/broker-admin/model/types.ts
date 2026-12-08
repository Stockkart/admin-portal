import type {
  BrokerBankChangeResponse,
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
  BrokerBankChangeResponse,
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
