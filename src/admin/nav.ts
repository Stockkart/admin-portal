import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeftRight,
  BadgeCheck,
  BookOpen,
  GraduationCap,
  Handshake,
  Landmark,
  Banknote,
  Network,
  Megaphone,
  UserCheck,
  Package,
  Receipt,
  Store,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { ADMIN_PATHS } from './session/adminGuard';

export interface AdminNavItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

/** The admin app's sidebar; routes are declared in app/routes.ts. */
export const ADMIN_NAV: AdminNavItem[] = [
  { path: ADMIN_PATHS.mis, label: 'Revenue MIS', icon: TrendingUp },
  { path: ADMIN_PATHS.shops, label: 'Shops', icon: Store },
  { path: ADMIN_PATHS.transactions, label: 'Transactions', icon: ArrowLeftRight },
  { path: ADMIN_PATHS.wallet, label: 'Wallet', icon: Wallet },
  { path: ADMIN_PATHS.users, label: 'Users', icon: UserCog },
  { path: ADMIN_PATHS.referrals, label: 'Referral operations', icon: Handshake },
  { path: ADMIN_PATHS.vouchers, label: 'Vouchers', icon: Receipt },
  { path: ADMIN_PATHS.campaigns, label: 'Sale campaigns', icon: Megaphone },
  { path: ADMIN_PATHS.catalogue, label: 'Plans & add-ons', icon: Package },
  { path: ADMIN_PATHS.brokers, label: 'Brokers', icon: UserCheck },
  { path: ADMIN_PATHS.brokerTree, label: 'Broker network', icon: Network },
  { path: ADMIN_PATHS.brokerReviews, label: 'Broker sale reviews', icon: BadgeCheck },
  { path: ADMIN_PATHS.brokerTraining, label: 'Broker training', icon: GraduationCap },
  { path: ADMIN_PATHS.brokerCourse, label: 'Broker course', icon: BookOpen },
  { path: ADMIN_PATHS.brokerWithdrawals, label: 'Broker withdrawals', icon: Banknote },
  { path: ADMIN_PATHS.brokerKycChanges, label: 'Broker KYC changes', icon: Landmark },
  { path: ADMIN_PATHS.admins, label: 'Admins', icon: Users },
];
