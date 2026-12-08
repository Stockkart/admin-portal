import type { BadgeVariant } from '@inventory-platform/ui-kit';
import type { BrokerStatus } from '../model/types';

export {
  adminErrorMessage as errorText,
  formatAdminDateTime as formatDateTime,
} from '../../admin/forms/adminForms';

export const BROKER_STATUSES: BrokerStatus[] = [
  'INVITED',
  'PENDING',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
];

const LABELS: Record<BrokerStatus, { label: string; variant: BadgeVariant }> = {
  INVITED: { label: 'Invited', variant: 'info' },
  PENDING: { label: 'Pending approval', variant: 'warning' },
  APPROVED: { label: 'Approved', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'danger' },
  SUSPENDED: { label: 'Suspended', variant: 'danger' },
};

export function brokerStatusBadge(status: BrokerStatus) {
  return LABELS[status] ?? { label: status, variant: 'neutral' as const };
}

/** Table cells that may hold nothing show a dash. */
export const orDash = (value: string | null | undefined) => (value ? value : '—');
