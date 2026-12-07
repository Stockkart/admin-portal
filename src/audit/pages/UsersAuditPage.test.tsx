// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AuditMembershipRow,
  AuditUserRow,
  AuditUsersPageResponse,
} from '@inventory-platform/audit/types';
import { UsersAuditPage } from './UsersAuditPage';

const queryMock = vi.fn();
const shopsMock = vi.fn();

vi.mock('@inventory-platform/api-client', () => ({ isApiError: () => false }));
vi.mock('../queries/hooks', () => ({
  useAuditUsersQuery: (f: unknown) => queryMock(f),
  useAuditShopsQuery: (f: unknown, o: unknown) => shopsMock(f, o),
}));
vi.mock('../api/audit.api', () => ({ auditApi: { exportUsers: vi.fn() } }));

function membership(over: Partial<AuditMembershipRow> = {}): AuditMembershipRow {
  return {
    shopId: 's1',
    shopName: 'Kuber Pharma',
    shopState: 'GJ',
    role: 'OWNER',
    relationship: 'OWNER',
    active: true,
    joinedAt: '2026-09-02T05:00:00Z',
    endedAt: null,
    hrDesignation: null,
    hrEmployeeCode: null,
    customPermissions: false,
    ...over,
  };
}

function user(over: Partial<AuditUserRow> = {}): AuditUserRow {
  return {
    userId: 'u1',
    name: 'Ravi Kumar',
    phone: '9800000012',
    email: 'ravi@example.com',
    active: true,
    inviteAccepted: true,
    createdAt: '2026-09-02T05:00:00Z',
    lastTokenIssuedAt: null,
    legacyOnly: false,
    shops: [membership()],
    ...over,
  };
}

function page(entries: AuditUserRow[]): AuditUsersPageResponse {
  return {
    entries,
    page: 0,
    size: 25,
    totalItems: entries.length,
    totalPages: 1,
    summary: {
      totalUsers: 112,
      active: 104,
      inactive: 8,
      byRole: { OWNER: 38, ADMIN: 1, MANAGER: 9, CASHIER: 41, WORKER: 20, SUPER_USER: 2 },
      owners: 38,
      multiShopUsers: 3,
      usersWithoutShop: 2,
      pendingInvites: 4,
    },
  };
}

/**
 * jsdom cannot open a new tab. Added after React's own root listener, so the router still sees the
 * click first; this only swallows the browser default that the router left alone.
 */
function leaveToBrowser(container: HTMLElement) {
  container.addEventListener('click', (event) => event.preventDefault(), { once: true });
}

function Probe() {
  const location = useLocation();
  return (
    <>
      <output data-testid="url">{location.search}</output>
      <output data-testid="path">{location.pathname}</output>
      <output data-testid="state">{JSON.stringify(location.state)}</output>
    </>
  );
}

function renderPage(url = '/users') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <UsersAuditPage />
      <Probe />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  shopsMock.mockReturnValue({
    data: {
      entries: [
        { shopId: 's1', shopName: 'Kuber Pharma', shopState: 'GJ', shopPhone: '9800000001' },
      ],
    },
    isFetching: false,
    isError: false,
  });
  queryMock.mockReturnValue({ data: page([user()]), isLoading: false, isError: false });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('UsersAuditPage', () => {
  it('superUserTileShown', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Super users 2/ }));
    expect(screen.getByTestId('url').textContent).toBe('?role=SUPER_USER');
    fireEvent.click(screen.getByRole('button', { name: /^Super users 2/ }));
    expect(screen.getByTestId('url').textContent).toBe('');
  });

  it('noShopTileSetsMembershipNone', () => {
    renderPage('/users?page=2');
    fireEvent.click(screen.getByRole('button', { name: /^No shop 2/ }));
    expect(screen.getByTestId('url').textContent).toBe('?membership=NONE');
  });

  it('endedMembershipMarkedLeft', () => {
    queryMock.mockReturnValue({
      data: page([
        user({
          shops: [
            membership(),
            membership({
              shopId: 's2',
              shopName: 'Sports King',
              role: 'WORKER',
              relationship: 'INVITED',
              active: false,
              endedAt: '2026-11-20T05:00:00Z',
            }),
          ],
        }),
      ]),
      isLoading: false,
      isError: false,
    });
    renderPage();
    expect(screen.getByText(/left 20 Nov 2026/)).toBeInTheDocument();
  });

  it('shopsCellOmitsMissingParts', () => {
    queryMock.mockReturnValue({
      data: page([
        user({
          shops: [
            membership({ role: 'CASHIER', hrDesignation: 'Pharmacist', hrEmployeeCode: 'EMP-004' }),
            membership({ shopId: 's2', shopName: 'B Shop', role: 'WORKER', hrEmployeeCode: 'E9' }),
            membership({
              shopId: 's3',
              shopName: 'C Shop',
              role: 'MANAGER',
              hrDesignation: 'Lead',
            }),
            membership({ shopId: 's4', shopName: 'D Shop', role: 'ADMIN' }),
          ],
        }),
      ]),
      isLoading: false,
      isError: false,
    });
    renderPage();
    expect(screen.getByText('(CASHIER · Pharmacist, EMP-004)')).toBeInTheDocument();
    expect(screen.getByText('(WORKER · E9)')).toBeInTheDocument();
    expect(screen.getByText('(MANAGER · Lead)')).toBeInTheDocument();
    expect(screen.getByText('(ADMIN)')).toBeInTheDocument();
  });

  it('showsLegacyBadgeAndDashForNoSignIn', () => {
    queryMock.mockReturnValue({
      data: page([user({ legacyOnly: true })]),
      isLoading: false,
      isError: false,
    });
    renderPage();
    expect(screen.getByText('legacy')).toBeInTheDocument();
    expect(screen.getByText('Last sign-in (recent only)')).toBeInTheDocument();
  });

  it('shopChipClearsShopFilter', () => {
    renderPage('/users?shopId=s1');
    expect(screen.getByText(/Only Kuber Pharma/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear shop' }));
    expect(screen.getByTestId('url').textContent).toBe('');
  });

  it('shopNameLinksToShopDetail', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Kuber Pharma' })).toHaveAttribute('href', '/shops/s1');
  });

  it('userNameIsALinkThatCarriesTheListSearch', () => {
    renderPage('/users?role=ADMIN');
    const link = screen.getByRole('link', { name: 'Ravi Kumar' });
    expect(link).toHaveAttribute('href', '/users/u1');
    fireEvent.click(link);
    expect(screen.getByTestId('path').textContent).toBe('/users/u1');
    expect(JSON.parse(screen.getByTestId('state').textContent ?? '')).toEqual({
      fromSearch: '?role=ADMIN',
    });
  });

  it('modifierClickOnShopLinkDoesNotOpenTheUserRow', () => {
    const { container } = renderPage();
    leaveToBrowser(container);
    fireEvent.click(screen.getByRole('link', { name: 'Kuber Pharma' }), { metaKey: true });
    expect(screen.getByTestId('path').textContent).toBe('/users');
  });

  it('exportCapNoteShownWhenMoreThan5000Rows', () => {
    const base = page([user()]);
    queryMock.mockReturnValue({
      data: { ...base, totalItems: 5001 },
      isLoading: false,
      isError: false,
    });
    renderPage();
    expect(screen.getByText('Export includes the first 5,000 rows')).toBeInTheDocument();
  });

  it('picking a shop in the picker writes shopId, resets the page, keeps the other filters and shows the chip', () => {
    vi.useFakeTimers();
    try {
      renderPage('/users?page=2&role=OWNER');
      expect(screen.queryByRole('button', { name: 'Clear shop' })).toBeNull();
      fireEvent.change(screen.getByRole('combobox', { name: 'Find a shop' }), {
        target: { value: 'kub' },
      });
      act(() => {
        vi.advanceTimersByTime(400);
      });
      fireEvent.click(screen.getByRole('option', { name: /Kuber Pharma/ }));
      const search = screen.getByTestId('url').textContent ?? '';
      expect(search).toContain('shopId=s1');
      expect(search).toContain('role=OWNER');
      expect(search).not.toContain('page=');

      expect(screen.getByRole('button', { name: 'Clear shop' })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
