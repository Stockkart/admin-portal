import { apiClient } from '@inventory-platform/api-client';
import type { ApiResponse } from '@inventory-platform/contracts';
import type {
  AuditShopDetailResponse,
  AuditShopsFilters,
  AuditShopsPageResponse,
  AuditTransactionsFilters,
  AuditTransactionsPageResponse,
  AuditUserDetailResponse,
  AuditUsersFilters,
  AuditUsersPageResponse,
  AuditWalletFilters,
  AuditWalletPageResponse,
} from '@inventory-platform/audit/types';
import {
  toShopsApiParams,
  toShopsExportParams,
  toTransactionsApiParams,
  toTransactionsExportParams,
  toUsersApiParams,
  toUsersExportParams,
  toWalletApiParams,
  toWalletExportParams,
} from '../filters';
import { AUDIT_ENDPOINTS } from './endpoints';

/** Platform admin audit calls (read only). */
export const auditApi = {
  listShops: async (filters: AuditShopsFilters): Promise<AuditShopsPageResponse> => {
    const response = await apiClient.get<ApiResponse<AuditShopsPageResponse>>(
      AUDIT_ENDPOINTS.SHOPS,
      toShopsApiParams(filters),
    );
    return response.data;
  },

  exportShops: (filters: AuditShopsFilters): Promise<Blob> =>
    apiClient.getBlob(AUDIT_ENDPOINTS.SHOPS_EXPORT, { params: toShopsExportParams(filters) }),

  getShop: async (shopId: string): Promise<AuditShopDetailResponse> => {
    const response = await apiClient.get<ApiResponse<AuditShopDetailResponse>>(
      AUDIT_ENDPOINTS.SHOP(shopId),
    );
    return response.data;
  },

  listTransactions: async (
    filters: AuditTransactionsFilters,
  ): Promise<AuditTransactionsPageResponse> => {
    const response = await apiClient.get<ApiResponse<AuditTransactionsPageResponse>>(
      AUDIT_ENDPOINTS.TRANSACTIONS,
      toTransactionsApiParams(filters),
    );
    return response.data;
  },

  exportTransactions: (filters: AuditTransactionsFilters): Promise<Blob> =>
    apiClient.getBlob(AUDIT_ENDPOINTS.TRANSACTIONS_EXPORT, {
      params: toTransactionsExportParams(filters),
    }),

  listWallet: async (filters: AuditWalletFilters): Promise<AuditWalletPageResponse> => {
    const response = await apiClient.get<ApiResponse<AuditWalletPageResponse>>(
      AUDIT_ENDPOINTS.WALLET,
      toWalletApiParams(filters),
    );
    return response.data;
  },

  exportWallet: (filters: AuditWalletFilters): Promise<Blob> =>
    apiClient.getBlob(AUDIT_ENDPOINTS.WALLET_EXPORT, { params: toWalletExportParams(filters) }),

  listUsers: async (filters: AuditUsersFilters): Promise<AuditUsersPageResponse> => {
    const response = await apiClient.get<ApiResponse<AuditUsersPageResponse>>(
      AUDIT_ENDPOINTS.USERS,
      toUsersApiParams(filters),
    );
    return response.data;
  },

  exportUsers: (filters: AuditUsersFilters): Promise<Blob> =>
    apiClient.getBlob(AUDIT_ENDPOINTS.USERS_EXPORT, { params: toUsersExportParams(filters) }),

  getUser: async (userId: string): Promise<AuditUserDetailResponse> => {
    const response = await apiClient.get<ApiResponse<AuditUserDetailResponse>>(
      AUDIT_ENDPOINTS.USER(userId),
    );
    return response.data;
  },
};
