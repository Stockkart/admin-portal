import { createQueryKeyFactory } from '@inventory-platform/query';

const base = createQueryKeyFactory('broker-admin');

export const brokerAdminKeys = {
  ...base,
  list: (status: string) => [...base.all, 'list', status] as const,
  tree: () => [...base.all, 'tree'] as const,
  detail: (id: string) => [...base.all, 'detail', id] as const,
  rules: (id: string) => [...base.all, 'rules', id] as const,
  poolPreview: (planCode: string, rule: object) =>
    [...base.all, 'pool-preview', planCode, rule] as const,
  sellRightPreview: (planCode: string, percent: number) =>
    [...base.all, 'sell-right-preview', planCode, percent] as const,
  ruleChanges: (id: string) => [...base.all, 'rule-changes', id] as const,
  kycChanges: () => [...base.all, 'kyc-changes'] as const,
  ledger: (brokerId: string, orderId: string) =>
    [...base.all, 'ledger', brokerId, orderId] as const,
  reviews: () => [...base.all, 'reviews'] as const,
  training: () => [...base.all, 'training'] as const,
  course: () => [...base.all, 'course'] as const,
  courseProgress: () => [...base.all, 'course-progress'] as const,
  withdrawals: (status: string) => [...base.all, 'withdrawals', status] as const,
};
