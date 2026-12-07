import type { BadgeVariant } from '@inventory-platform/ui-kit';
import type {
  AuditKind,
  AuditOrderStatus,
  AuditWalletSource,
  ShopDisplayStatus,
} from '@inventory-platform/audit/types';

export const SHOP_STATUS_LABELS: Record<ShopDisplayStatus, string> = {
  TRIAL: 'Trial',
  ACTIVE: 'Active',
  TRIAL_ENDED: 'Trial ended',
  PLAN_EXPIRED: 'Plan expired',
  CANCELLED: 'Cancelled',
  NONE: 'No plan',
};

export const SHOP_STATUS_VARIANTS: Record<ShopDisplayStatus, BadgeVariant> = {
  TRIAL: 'info',
  ACTIVE: 'success',
  TRIAL_ENDED: 'warning',
  PLAN_EXPIRED: 'danger',
  CANCELLED: 'neutral',
  NONE: 'neutral',
};

export const ORDER_STATUS_LABELS: Record<AuditOrderStatus, string> = {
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

export const ORDER_STATUS_VARIANTS: Record<AuditOrderStatus, BadgeVariant> = {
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

export const KIND_LABELS: Record<AuditKind, string> = {
  PLAN: 'Plan',
  ADD_ON_ONLY: 'Add-on only',
  UPGRADE: 'Upgrade',
  GRANT: 'Grant',
  LEGACY: 'Legacy',
};

export const WALLET_SOURCE_LABELS: Record<AuditWalletSource, string> = {
  REFERRAL_REWARD: 'Referral reward',
  ORDER_RESERVATION: 'Order reservation',
  RESERVATION_RELEASE: 'Reservation release',
  ORDER_REDEMPTION: 'Order redemption',
  MANUAL_ADJUSTMENT: 'Manual adjustment',
  CLAWBACK: 'Clawback',
  ORDER_REFUND: 'Order refund',
};
