// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AuditWalletPageResponse,
  AuditWalletRow,
  AuditWalletTotals,
} from '@inventory-platform/audit/types';
import { WalletAuditPage } from './WalletAuditPage';

const queryMock = vi.fn();
const shopsMock = vi.fn();
const exportWallet = vi.fn();
const downloadCsv = vi.fn();

vi.mock('@inventory-platform/api-client', () => ({ isApiError: () => false }));
vi.mock('../queries/hooks', () => ({
  useAuditWalletQuery: (f: unknown) => queryMock(f),
  useAuditShopsQuery: (f: unknown, o: unknown) => shopsMock(f, o),
}));
vi.mock('../api/audit.api', () => ({
  auditApi: { exportWallet: (f: unknown) => exportWallet(f) },
}));
vi.mock('../ui/downloadCsv', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../ui/downloadCsv')>()),
  downloadCsv: (...args: unknown[]) => downloadCsv(...args),
}));

function row(over: Partial<AuditWalletRow> = {}): AuditWalletRow {
  return {
    entryId: 'e1',
    referenceId: 'ref1',
    createdAt: '2026-11-12T05:00:00Z',
    shopId: 's1',
    shopName: 'Kuber Pharma',
    source: 'REFERRAL_REWARD',
    sourceId: 'rw1',
    amount: 500,
    availableDelta: 500,
    reservedDelta: 0,
    outstandingDelta: 0,
    availableAfter: 1500,
    reservedAfter: 0,
    outstandingAfter: 0,
    note: 'Referral reward',
    createdByUserId: null,
    linkedOrderId: null,
    referral: { refereeShopName: 'Sports King', status: 'APPROVED' },
    ...over,
  };
}

function totals(over: Partial<AuditWalletTotals> = {}): AuditWalletTotals {
  return {
    rewardsCredited: 12000,
    spentOnOrders: 3000,
    refundedToWallet: 400,
    clawedBack: 250,
    manualAdjustmentsNet: -100,
    outstandingLiability: 9000,
    unrecoveredClawback: 75,
    ...over,
  };
}

function page(
  entries: AuditWalletRow[],
  t: Partial<AuditWalletTotals> = {},
): AuditWalletPageResponse {
  return {
    entries,
    page: 0,
    size: 25,
    totalItems: entries.length,
    totalPages: 1,
    totals: totals(t),
  };
}

function Probe() {
  const location = useLocation();
  return <output data-testid="url">{location.search}</output>;
}

function renderPage(url = '/wallet') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <WalletAuditPage />
      <Probe />
    </MemoryRouter>,
  );
}

function mockData(data: AuditWalletPageResponse) {
  queryMock.mockReturnValue({ data, isLoading: false, isError: false });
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
  mockData(page([row()]));
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('WalletAuditPage', () => {
  it('totalsShowMisBuckets', () => {
    renderPage();
    expect(screen.getByText(/Rewards credited ₹12,000\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Spent on orders ₹3,000\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Refunded to wallet ₹400\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Clawed back ₹250\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Manual net ₹-100\.00/)).toBeInTheDocument();
  });

  it('globalTotalsLabelledAllWallets', () => {
    renderPage('/wallet?shopId=s1');
    expect(
      screen.getByText(/Outstanding liability \(all wallets\) ₹9,000\.00/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Unrecovered clawback \(all wallets\) ₹75\.00/)).toBeInTheDocument();
    expect(screen.queryByText(/Rewards credited.*all wallets/)).toBeNull();
  });

  it('sourceFilterWritesUrl', () => {
    renderPage('/wallet?page=2');
    fireEvent.click(screen.getByRole('button', { name: 'Source' }));
    fireEvent.click(screen.getByRole('option', { name: 'Clawback' }));
    expect(screen.getByTestId('url').textContent).toBe('?source=CLAWBACK');
  });

  it('negativeAmountUsesDangerStyle', () => {
    mockData(page([row({ source: 'CLAWBACK', amount: -250, availableDelta: -250 })]));
    renderPage();
    const cell = screen.getByText('₹-250.00', { selector: '[data-amount]' });
    expect(cell).toHaveAttribute('data-amount', 'negative');
  });

  it('shopLinkGoesToShopDetail', () => {
    renderPage();
    const link = screen.getByRole('link', { name: 'Kuber Pharma' });
    expect(link).toHaveAttribute('href', '/shops/s1');
  });

  it('refereeShownForReferralRows', () => {
    renderPage();
    expect(screen.getByText(/Sports King/)).toBeInTheDocument();
  });

  it('linkedOrderShownAsPlainText', () => {
    mockData(
      page([row({ source: 'ORDER_REDEMPTION', linkedOrderId: 'order_77', referral: null })]),
    );
    renderPage();
    expect(screen.getByText('order_77')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'order_77' })).toBeNull();
  });

  it('wholeHistoryWhenShopWithoutDates', () => {
    renderPage('/wallet?shopId=s1');
    expect(screen.getByText(/All dates for Kuber Pharma/)).toBeInTheDocument();
    expect(queryMock).toHaveBeenCalledWith(
      expect.objectContaining({ shopId: 's1', from: null, to: null }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear shop' }));
    expect(screen.getByTestId('url').textContent).toBe('');
  });

  it('showsApiErrorMessage', () => {
    queryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error('date range is more than 366 days'),
    });
    renderPage();
    expect(screen.getByText('date range is more than 366 days')).toBeInTheDocument();
  });

  it('exportUsesCurrentFilters', async () => {
    exportWallet.mockResolvedValue(new Blob(['x']));
    renderPage('/wallet?source=CLAWBACK&from=2026-11-01&to=2026-11-30');
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    await waitFor(() => expect(downloadCsv).toHaveBeenCalled());
    expect(exportWallet).toHaveBeenCalledWith(
      expect.objectContaining({ source: 'CLAWBACK', from: '2026-11-01', to: '2026-11-30' }),
    );
    expect(downloadCsv.mock.calls[0]?.[1]).toBe('stockkart-wallet-2026-11-01_2026-11-30.csv');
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

  it('picking a shop in the picker writes shopId, resets the page, keeps the other filters and shows the chip (whole history)', () => {
    vi.useFakeTimers();
    try {
      renderPage('/wallet?page=2&source=CLAWBACK');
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
      expect(search).toContain('source=CLAWBACK');
      expect(search).not.toContain('page=');
      expect(search).not.toContain('from=');
      expect(search).not.toContain('to=');
      expect(screen.getByText(/All dates for/)).toBeTruthy();

      expect(screen.getByRole('button', { name: 'Clear shop' })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
