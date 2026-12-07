import { createQueryKeyFactory } from '@inventory-platform/query';
import type {
  AuditShopsFilters,
  AuditTransactionsFilters,
  AuditUsersFilters,
  AuditWalletFilters,
} from '@inventory-platform/audit/types';

const base = createQueryKeyFactory('audit');

export const auditKeys = {
  ...base,
  shops: (filters: AuditShopsFilters) => [...base.all, 'shops', filters] as const,
  shop: (shopId: string) => [...base.all, 'shop', shopId] as const,
  transactions: (filters: AuditTransactionsFilters) =>
    [...base.all, 'transactions', filters] as const,
  wallet: (filters: AuditWalletFilters) => [...base.all, 'wallet', filters] as const,
  users: (filters: AuditUsersFilters) => [...base.all, 'users', filters] as const,
  user: (userId: string) => [...base.all, 'user', userId] as const,
};
