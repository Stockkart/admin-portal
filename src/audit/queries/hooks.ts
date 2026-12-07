import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type {
  AuditShopsFilters,
  AuditTransactionsFilters,
  AuditUsersFilters,
  AuditWalletFilters,
} from '@inventory-platform/audit/types';
import { auditApi } from '../api/audit.api';
import { auditKeys } from './keys';

export function useAuditShopsQuery(filters: AuditShopsFilters, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: auditKeys.shops(filters),
    queryFn: () => auditApi.listShops(filters),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  });
}

export function useAuditTransactionsQuery(filters: AuditTransactionsFilters) {
  return useQuery({
    queryKey: auditKeys.transactions(filters),
    queryFn: () => auditApi.listTransactions(filters),
    placeholderData: keepPreviousData,
  });
}

export function useAuditWalletQuery(filters: AuditWalletFilters) {
  return useQuery({
    queryKey: auditKeys.wallet(filters),
    queryFn: () => auditApi.listWallet(filters),
    placeholderData: keepPreviousData,
  });
}

export function useAuditUsersQuery(filters: AuditUsersFilters) {
  return useQuery({
    queryKey: auditKeys.users(filters),
    queryFn: () => auditApi.listUsers(filters),
    placeholderData: keepPreviousData,
  });
}

export function useAuditShopDetailQuery(shopId: string | null) {
  return useQuery({
    queryKey: auditKeys.shop(shopId ?? ''),
    queryFn: () => auditApi.getShop(shopId ?? ''),
    enabled: Boolean(shopId),
    placeholderData: keepPreviousData,
  });
}

export function useAuditUserDetailQuery(userId: string | null) {
  return useQuery({
    queryKey: auditKeys.user(userId ?? ''),
    queryFn: () => auditApi.getUser(userId ?? ''),
    enabled: Boolean(userId),
    placeholderData: keepPreviousData,
  });
}
