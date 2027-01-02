import { isApiError } from '@inventory-platform/api-client';
import type { BrokerStatus } from '../model/types';

export const BROKER_PATHS = {
  home: '/broker',
  login: '/broker/login',
  acceptInvite: '/broker/accept-invite',
  forgotPassword: '/broker/forgot-password',
  resetPassword: '/broker/reset-password',
  changePassword: '/broker/change-password',
  profile: '/broker/profile',
  awaitingApproval: '/broker/awaiting-approval',
  network: '/broker/network',
  vouchers: '/broker/vouchers',
  course: '/broker/course',
  earnings: '/broker/earnings',
  withdrawals: '/broker/withdrawals',
} as const;

export type BrokerSessionStatus = 'idle' | 'loading' | 'ready' | 'error' | 'unavailable';

/** Only a 401 ends the session; a server error or no network keeps the token. */
export function brokerSessionStatus({
  hasToken,
  hasBroker,
  error,
}: {
  hasToken: boolean;
  hasBroker: boolean;
  error: unknown;
}): BrokerSessionStatus {
  if (!hasToken) return 'idle';
  if (hasBroker) return 'ready';
  if (error == null) return 'loading';
  return isApiError(error) && error.status === 401 ? 'error' : 'unavailable';
}

/** Brokers who are not approved yet (or were rejected) get the profile and waiting pages only. */
export function isLimitedBroker(status: BrokerStatus | undefined): boolean {
  return status === 'PENDING' || status === 'INVITED' || status === 'REJECTED';
}

const LIMITED_ALLOWED: string[] = [BROKER_PATHS.profile, BROKER_PATHS.awaitingApproval];

/** Where a signed-in broker lands: the full app when approved, the onboarding pages otherwise. */
export function brokerHomePath(status: BrokerStatus | undefined): string {
  return isLimitedBroker(status) ? BROKER_PATHS.profile : BROKER_PATHS.home;
}

export interface BrokerGuardInput {
  area: 'login' | 'app';
  hasToken: boolean;
  status: BrokerSessionStatus;
  brokerStatus?: BrokerStatus;
  pathname: string;
}

/** Where to send the broker, or null to stay. */
export function brokerRedirect({
  area,
  hasToken,
  status,
  brokerStatus,
  pathname,
}: BrokerGuardInput): string | null {
  const signedIn = hasToken && status === 'ready';
  if (area === 'login') return signedIn ? brokerHomePath(brokerStatus) : null;
  if (!hasToken || status === 'error') return BROKER_PATHS.login;
  if (status !== 'ready') return null;
  if (isLimitedBroker(brokerStatus) && !LIMITED_ALLOWED.includes(pathname.replace(/\/$/, ''))) {
    return BROKER_PATHS.awaitingApproval;
  }
  return null;
}
