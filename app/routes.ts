import { index, layout, route, type RouteConfig } from '@react-router/dev/routes';

/** Paths from `app/` to the feature folders under `src/`. */
const ADMIN = '../src/admin/routes';
const AUDIT = '../src/audit/routes';
const BROKER = '../src/broker/routes';
const BROKER_ADMIN = '../src/broker-admin/routes';
const PLAN = '../src/plan-admin/routes';

/** Sign-in pages sit outside the admin layout; every tool sits inside it. */
export default [
  route('login', `${ADMIN}/login.tsx`),
  route('change-password', `${ADMIN}/change-password.tsx`),
  route('reset-password', `${ADMIN}/reset-password.tsx`),
  route('broker/login', `${BROKER}/login.tsx`),
  route('broker/accept-invite', `${BROKER}/accept-invite.tsx`),
  route('broker/forgot-password', `${BROKER}/forgot-password.tsx`),
  route('broker/reset-password', `${BROKER}/reset-password.tsx`),
  route('broker', `${BROKER}/layout.tsx`, [
    index(`${BROKER}/home.tsx`),
    route('profile', `${BROKER}/profile.tsx`),
    route('awaiting-approval', `${BROKER}/awaiting-approval.tsx`),
    route('network', `${BROKER}/network.tsx`),
    route('vouchers', `${BROKER}/vouchers.tsx`),
    route('course', `${BROKER}/course.tsx`),
    route('earnings', `${BROKER}/earnings.tsx`),
    route('withdrawals', `${BROKER}/withdrawals.tsx`),
    route('change-password', `${BROKER}/change-password.tsx`),
  ]),
  layout(`${ADMIN}/layout.tsx`, [
    index(`${ADMIN}/home.tsx`),
    route('admins', `${ADMIN}/admins.tsx`),
    route('mis', `${PLAN}/platform-admin-mis.tsx`),
    route('shops', `${AUDIT}/audit-shops.tsx`),
    route('shops/:shopId', `${AUDIT}/audit-shop-detail.tsx`),
    route('transactions', `${AUDIT}/audit-transactions.tsx`),
    route('wallet', `${AUDIT}/audit-wallet.tsx`),
    route('users', `${AUDIT}/audit-users.tsx`),
    route('users/:userId', `${AUDIT}/audit-user-detail.tsx`),
    route('referrals', `${PLAN}/platform-admin-referrals.tsx`),
    route('vouchers', `${PLAN}/platform-admin-vouchers.tsx`),
    route('campaigns', `${PLAN}/platform-admin-campaigns.tsx`),
    route('catalogue', `${PLAN}/platform-admin-catalogue.tsx`),
    route('brokers', `${BROKER_ADMIN}/brokers.tsx`),
    route('brokers/:id', `${BROKER_ADMIN}/broker-detail.tsx`),
    route('broker-tree', `${BROKER_ADMIN}/broker-tree.tsx`),
    route('broker-reviews', `${BROKER_ADMIN}/broker-reviews.tsx`),
    route('broker-training', `${BROKER_ADMIN}/broker-training.tsx`),
    route('broker-course', `${BROKER_ADMIN}/broker-course.tsx`),
    route('broker-withdrawals', `${BROKER_ADMIN}/broker-withdrawals.tsx`),
    route('broker-kyc-changes', `${BROKER_ADMIN}/broker-kyc-changes.tsx`),
    route('broker-bank-changes', `${BROKER_ADMIN}/broker-bank-changes.tsx`),
  ]),
] satisfies RouteConfig;
