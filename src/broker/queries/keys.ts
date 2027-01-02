import { createQueryKeyFactory } from '@inventory-platform/query';

const base = createQueryKeyFactory('broker');

export const brokerKeys = {
  ...base,
  me: () => [...base.all, 'me'] as const,
  network: () => [...base.all, 'network'] as const,
  invites: () => [...base.all, 'invites'] as const,
  rules: (id: string) => [...base.all, 'rules', id] as const,
  sellRightPreview: () => [...base.all, 'sell-right-preview'] as const,
  notices: () => [...base.all, 'notices'] as const,
  vouchers: () => [...base.all, 'vouchers'] as const,
  voucherPreview: (r: unknown) => [...base.all, 'voucher-preview', r] as const,
  balance: () => [...base.all, 'balance'] as const,
  earnings: (page: number, size: number) => [...base.all, 'earnings', page, size] as const,
  withdrawals: () => [...base.all, 'withdrawals'] as const,
  course: () => [...base.all, 'course'] as const,
  pendingKycChange: () => [...base.all, 'pending-kyc-change'] as const,
};
