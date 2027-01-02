import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import {
  Coins,
  FileText,
  Gift,
  GraduationCap,
  Home,
  KeyRound,
  LogOut,
  Network,
  Receipt,
  UserRound,
} from 'lucide-react';
import {
  AppShell,
  Box,
  Button,
  CenteredLoader,
  Inline,
  Stack,
  Text,
  ThemeMenu,
  navItemClassName,
  navItemIconClassName,
  navItemLabelClassName,
  shellChrome,
} from '@inventory-platform/ui-kit';
import { SessionUnavailable } from '../../admin/ui/SessionUnavailable';
import { useBrokerLogoutMutation } from '../queries/hooks';
import { BROKER_PATHS, isLimitedBroker } from '../session/brokerGuard';
import { useBrokerSession } from '../session/useBrokerSession';

interface BrokerNavItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

const FULL_NAV: BrokerNavItem[] = [
  { path: BROKER_PATHS.home, label: 'Home', icon: Home },
  { path: BROKER_PATHS.network, label: 'My network', icon: Network },
  { path: BROKER_PATHS.vouchers, label: 'Vouchers', icon: Gift },
  { path: BROKER_PATHS.course, label: 'Course', icon: GraduationCap },
  { path: BROKER_PATHS.earnings, label: 'Earnings', icon: Receipt },
  { path: BROKER_PATHS.withdrawals, label: 'Withdrawals', icon: Coins },
  { path: BROKER_PATHS.profile, label: 'Profile and KYC', icon: UserRound },
];

/** Not yet approved: only the profile form and the waiting page. */
const LIMITED_NAV: BrokerNavItem[] = [
  { path: BROKER_PATHS.awaitingApproval, label: 'Approval status', icon: FileText },
  { path: BROKER_PATHS.profile, label: 'Profile and KYC', icon: UserRound },
];

export function brokerNavFor(status: Parameters<typeof isLimitedBroker>[0]): BrokerNavItem[] {
  return isLimitedBroker(status) ? LIMITED_NAV : FULL_NAV;
}

/** Broker app chrome: its own nav, never the admin tools. */
export function BrokerShell({ children }: { children: ReactNode }) {
  const { broker, checking, unavailable, retrying, retry } = useBrokerSession('app');
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const logout = useBrokerLogoutMutation();

  if (unavailable) return <SessionUnavailable retrying={retrying} onRetry={retry} />;
  if (checking || !broker) return <CenteredLoader label="Checking your session…" />;

  const nav = brokerNavFor(broker.status);
  const active =
    [...nav]
      .sort((a, b) => b.path.length - a.path.length)
      .find((i) =>
        i.path === BROKER_PATHS.home ? pathname === i.path : pathname.startsWith(i.path),
      ) ?? null;
  const signOut = () =>
    logout.mutate(undefined, {
      onSettled: () => navigate(BROKER_PATHS.login, { replace: true }),
    });

  return (
    <AppShell
      sidebar={
        <>
          <Inline align="center" width="full" className={shellChrome.sidebarHeader}>
            <Link to={BROKER_PATHS.home} className={shellChrome.sidebarBrandLink}>
              <img
                src="/assets/logo/STOCKKART-3x.png"
                alt="StockKart"
                className={shellChrome.sidebarLogo}
              />
            </Link>
          </Inline>
          <Box as="nav" className={shellChrome.sidebarNav}>
            <Stack gap="xs" padding="sm">
              {nav.map((item) => {
                const isActive = item === active;
                const Icon = item.icon;
                return (
                  <Link key={item.path} to={item.path} className={navItemClassName(isActive)}>
                    <Box as="span" className={navItemIconClassName(isActive)}>
                      <Icon size={16} />
                    </Box>
                    <Text as="span" variant="micro" className={navItemLabelClassName}>
                      {item.label}
                    </Text>
                  </Link>
                );
              })}
            </Stack>
          </Box>
        </>
      }
      header={
        <Inline justify="between" align="center" width="full" className={shellChrome.headerBar}>
          <Text as="h1" className={shellChrome.headerTitle}>
            StockKart Broker{active ? ` · ${active.label}` : ''}
          </Text>
          <Inline align="center" gap="sm" className={shellChrome.headerActions}>
            <Text variant="caption" weight="semibold">
              {broker.name}
            </Text>
            <ThemeMenu />
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<KeyRound size={14} />}
              onClick={() => navigate(BROKER_PATHS.changePassword)}
            >
              Change password
            </Button>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<LogOut size={14} />}
              loading={logout.isPending}
              onClick={signOut}
            >
              Sign out
            </Button>
          </Inline>
        </Inline>
      }
    >
      {children}
    </AppShell>
  );
}
