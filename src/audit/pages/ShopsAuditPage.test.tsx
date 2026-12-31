// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditShopRow, AuditShopsPageResponse } from '@inventory-platform/audit/types';
import { ShopsAuditPage } from './ShopsAuditPage';

const queryMock = vi.fn();
const exportShops = vi.fn();
const downloadCsv = vi.fn();

vi.mock('@inventory-platform/api-client', () => ({ isApiError: () => false }));
vi.mock('../queries/hooks', () => ({ useAuditShopsQuery: (f: unknown) => queryMock(f) }));
vi.mock('../../plan-admin/queries/admin.hooks', () => ({
  useAdminPlansQuery: () => ({ data: [{ code: 'PRO', planName: 'Pro' }] }),
}));
vi.mock('../api/audit.api', () => ({
  auditApi: { exportShops: (f: unknown) => exportShops(f) },
}));
vi.mock('../ui/downloadCsv', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../ui/downloadCsv')>()),
  downloadCsv: (...args: unknown[]) => downloadCsv(...args),
}));

function row(over: Partial<AuditShopRow> = {}): AuditShopRow {
  return {
    shopId: 's1',
    shopName: 'Kuber Pharma',
    shopState: 'GJ',
    shopPhone: '9800000012',
    shopEmail: null,
    ownerName: 'Ravi',
    ownerPhone: '9700000034',
    ownerEmail: null,
    status: 'ACTIVE',
    planCode: 'PRO',
    planName: 'Pro',
    expiresAt: '2026-12-12T00:00:00Z',
    expiryMismatch: false,
    daysLeft: 5,
    lastPaidAt: null,
    lastPaidAmount: null,
    lifetimePaid: 0,
    lifetimePaidCash: 0,
    lifetimePaidWallet: 0,
    walletAvailable: 120,
    activeAddOns: [],
    ...over,
  };
}

function page(entries: AuditShopRow[]): AuditShopsPageResponse {
  return {
    entries,
    page: 0,
    size: 25,
    totalItems: entries.length,
    totalPages: 1,
    summary: {
      total: 38,
      trial: 30,
      activePaid: 6,
      expiringIn7Days: 3,
      expiringIn30Days: 5,
      trialEnded: 0,
      planExpired: 2,
      expiryMismatch: 1,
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

function renderPage(url = '/shops') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <ShopsAuditPage />
      <Probe />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  queryMock.mockReturnValue({ data: page([row()]), isLoading: false, isError: false });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ShopsAuditPage', () => {
  it('tileClickSetsStatusInUrl', () => {
    renderPage('/shops?page=2');
    fireEvent.click(screen.getByRole('button', { name: /^Plan expired/ }));
    expect(screen.getByTestId('url').textContent).toBe('?status=PLAN_EXPIRED');
    fireEvent.click(screen.getByRole('button', { name: /^Plan expired/ }));
    expect(screen.getByTestId('url').textContent).toBe('');
  });

  it('ownerPhoneHiddenWhenSameAsShop', () => {
    queryMock.mockReturnValue({
      data: page([row({ ownerPhone: ' 9800000012 ' })]),
      isLoading: false,
      isError: false,
    });
    renderPage();
    expect(screen.getAllByText('9800000012')).toHaveLength(1);
    expect(screen.queryByText(/owner/i)).toBeNull();
  });

  it('showsOwnerPhoneWhenDifferent', () => {
    renderPage();
    expect(screen.getByText('9700000034').closest('a')).toHaveAttribute('href', 'tel:9700000034');
  });

  it('showsApiErrorMessage', () => {
    queryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('size must be at most 100'),
    });
    renderPage();
    expect(screen.getByText('size must be at most 100')).toBeInTheDocument();
  });

  it('exportUsesCurrentFilters', async () => {
    exportShops.mockResolvedValue(new Blob(['x']));
    renderPage('/shops?status=TRIAL&q=kub');
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    await waitFor(() => expect(downloadCsv).toHaveBeenCalled());
    expect(exportShops).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'TRIAL', q: 'kub' }),
    );
    expect(String(downloadCsv.mock.calls[0]?.[1])).toMatch(/^stockkart-shops-\d{8}\.csv$/);
  });

  it('shopNameIsALinkThatCarriesTheListSearch', () => {
    renderPage('/shops?status=TRIAL');
    const link = screen.getByRole('link', { name: 'Kuber Pharma' });
    expect(link).toHaveAttribute('href', '/shops/s1');
    fireEvent.click(link);
    expect(screen.getByTestId('path').textContent).toBe('/shops/s1');
    expect(JSON.parse(screen.getByTestId('state').textContent ?? '')).toEqual({
      fromSearch: '?status=TRIAL',
    });
  });

  it('modifierClickOnShopNameLeavesNavigationToTheBrowser', () => {
    const { container } = renderPage();
    leaveToBrowser(container);
    fireEvent.click(screen.getByRole('link', { name: 'Kuber Pharma' }), { metaKey: true });
    expect(screen.getByTestId('path').textContent).toBe('/shops');
  });

  it('rowClickStillOpensTheShopWithTheListSearch', () => {
    renderPage('/shops?status=TRIAL');
    fireEvent.click(screen.getByText('Pro').closest('tr') as HTMLElement);
    expect(screen.getByTestId('path').textContent).toBe('/shops/s1');
    expect(JSON.parse(screen.getByTestId('state').textContent ?? '')).toEqual({
      fromSearch: '?status=TRIAL',
    });
  });

  it('marksHrShopsAsHrOnly', () => {
    queryMock.mockReturnValue({
      data: page([
        row({ shopName: 'First shop', verticalId: 'hr' }),
        row({ shopId: 's2', shopName: 'Second shop', verticalId: 'medical' }),
      ]),
      isLoading: false,
      isError: false,
    });
    renderPage();
    expect(screen.getAllByText('HR only')).toHaveLength(1);
    expect(screen.getByText('HR only').closest('tr')).toHaveTextContent('First shop');
  });

  it('exportCapNoteShownWhenMoreThan5000Rows', () => {
    const base = page([row()]);
    queryMock.mockReturnValue({
      data: { ...base, totalItems: 5001 },
      isLoading: false,
      isError: false,
    });
    renderPage();
    expect(screen.getByText('Export includes the first 5,000 rows')).toBeInTheDocument();
  });
});
