/** Admin audit REST paths. The API rejects anyone without the platform admin role. */
export const AUDIT_ENDPOINTS = {
  SHOPS: '/admin/audit/shops',
  SHOPS_EXPORT: '/admin/audit/shops/export',
  SHOP: (shopId: string) => `/admin/audit/shops/${encodeURIComponent(shopId)}`,
  TRANSACTIONS: '/admin/audit/transactions',
  TRANSACTIONS_EXPORT: '/admin/audit/transactions/export',
  WALLET: '/admin/audit/wallet',
  WALLET_EXPORT: '/admin/audit/wallet/export',
  USERS: '/admin/audit/users',
  USERS_EXPORT: '/admin/audit/users/export',
  USER: (userId: string) => `/admin/audit/users/${encodeURIComponent(userId)}`,
} as const;
