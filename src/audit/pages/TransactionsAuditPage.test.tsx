// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AuditTransactionRow,
  AuditTransactionsPageResponse,
  AuditTransactionTotals,
} from '@inventory-platform/audit/types';
import { TransactionsAuditPage } from './TransactionsAuditPage';

const queryMock = vi.fn();
const shopsMock = vi.fn();
const exportTransactions = vi.fn();
const downloadCsv = vi.fn();

vi.mock('@inventory-platform/api-client', () => ({ isApiError: () => false }));
vi.mock('../queries/hooks', () => ({
  useAuditTransactionsQuery: (f: unknown) => queryMock(f),
  useAuditShopsQuery: (f: unknown, o: unknown) => shopsMock(f, o),
}));
vi.mock('../api/audit.api', () => ({
  auditApi: { exportTransactions: (f: unknown) => exportTransactions(f) },
}));
vi.mock('../ui/downloadCsv', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../ui/downloadCsv')>()),
  downloadCsv: (...args: unknown[]) => downloadCsv(...args),
}));

function row(over: Partial<AuditTransactionRow> = {}): AuditTransactionRow {
  return {
    orderId: 'o1',
    transactionId: null,
    createdAt: '2026-11-12T05:00:00Z',
    paidAt: '2026-11-12T05:01:00Z',
    shopId: 's1',
    shopName: 'Kuber Pharma',
    kind: 'PLAN',
    planName: 'Pro',
    itemSummary: 'Pro ×1',
    subtotal: 5000,
    discountTotal: 0,
    upgradeCredit: 0,
    walletCredit: 0,
    taxableAmount: 5000,
    gstAmount: 900,
    gstEstimated: false,
    amount: 5900,
    refundedAmount: 0,
    netAmount: 5900,
    status: 'FULFILLED',
    latePayment: false,
    failureReason: null,
    receiptNumber: 'SKR/26-27/14',
    provider: 'RAZORPAY',
    providerOrderId: 'order_ABC',
    providerPaymentId: 'pay_XYZ',
    paymentMethod: 'upi',
    refundedAt: null,
    refundReason: null,
    refundSource: null,
    termsAcceptedAt: null,
    termsVersion: null,
    ...over,
  };
}

function totals(over: Partial<AuditTransactionTotals> = {}): AuditTransactionTotals {
  return {
    count: 23,
    charged: 41300,
    taxable: 35000,
    gst: 6300,
    gstEstimatedRows: 0,
    refunded: 1180,
    net: 40120,
    walletUsed: 500,
    discounts: 0,
    legacyCharged: 0,
    legacyRefunded: 0,
    grantCount: 0,
    dateBy: 'paid',
    ...over,
  };
}

function page(
  entries: AuditTransactionRow[],
  t: Partial<AuditTransactionTotals> = {},
): AuditTransactionsPageResponse {
  return {
    entries,
    page: 0,
    size: 25,
    totalItems: entries.length,
    totalPages: 1,
    totals: totals(t),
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
    </>
  );
}

function renderPage(url = '/transactions') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <TransactionsAuditPage />
      <Probe />
    </MemoryRouter>,
  );
}

function mockData(data: AuditTransactionsPageResponse) {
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

describe('TransactionsAuditPage', () => {
  it('grantRowIsGreyed', () => {
    mockData(
      page([
        row({
          orderId: null,
          transactionId: 't1',
          kind: 'GRANT',
          amount: 0,
          gstAmount: null,
          shopName: 'Sports King',
        }),
      ]),
    );
    renderPage();
    const tr = screen.getByText('Sports King').closest('tr');
    expect(tr).toHaveAttribute('data-muted', 'true');
    expect(tr?.querySelector('[data-muted-text]')).not.toBeNull();
  });

  it('estimatedGstMarked', () => {
    mockData(page([row({ gstEstimated: true })], { gstEstimatedRows: 2 }));
    renderPage();
    expect(screen.getByText(/\(2 est\.\)/)).toBeInTheDocument();
    expect(screen.getByText('est.')).toBeInTheDocument();
  });

  it('noEstimateMarkWhenNoneEstimated', () => {
    renderPage();
    expect(screen.queryByText(/est\./)).toBeNull();
  });

  it('createdDateLabelShown', () => {
    mockData(page([row()], { dateBy: 'created' }));
    renderPage('/transactions?dateBy=created');
    expect(screen.getByText(/by created date/i)).toBeInTheDocument();
  });

  it('noCreatedLabelWhenPaid', () => {
    renderPage();
    expect(screen.queryByText(/by created date/i)).toBeNull();
  });

  it('wholeHistoryWhenShopWithoutDates', () => {
    renderPage('/transactions?shopId=s1');
    expect(screen.getByText(/All dates for Kuber Pharma/)).toBeInTheDocument();
    expect(screen.getByLabelText('From')).toHaveValue('');
    expect(screen.getByLabelText('To')).toHaveValue('');
    expect(queryMock).toHaveBeenCalledWith(
      expect.objectContaining({ shopId: 's1', from: null, to: null }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear shop' }));
    expect(screen.getByTestId('url').textContent).toBe('');
  });

  it('legacyTotalsShownOnlyWhenNonZero', () => {
    renderPage();
    expect(screen.queryByText(/Legacy/)).toBeNull();
    cleanup();
    mockData(page([row()], { legacyCharged: 1180 }));
    renderPage();
    expect(screen.getByText(/Legacy charged/)).toBeInTheDocument();
  });

  it('showsTotalsFromApi', () => {
    renderPage();
    expect(screen.getByText(/Count 23/)).toBeInTheDocument();
    expect(screen.getByText(/Charged ₹41,300\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Net ₹40,120\.00/)).toBeInTheDocument();
  });

  it('rowExpandsWithoutNavigating', () => {
    renderPage();
    expect(screen.queryByText('pay_XYZ')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /details/i }));
    expect(screen.getByText('pay_XYZ')).toBeInTheDocument();
    expect(screen.getByText('order_ABC')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /details/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('showsWhenTheShopAgreedToTheNoRefundTerms', () => {
    mockData(page([row({ termsAcceptedAt: '2026-12-10T08:30:00Z', termsVersion: '2026-12-08' })]));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /details/i }));
    expect(screen.getByText('No-refund agreement')).toBeInTheDocument();
    expect(screen.getByText(/Agreed .*\(terms 2026-12-08\)/)).toBeInTheDocument();
  });

  it('saysAnOrderWithoutTheAgreementWasPlacedBeforeItWasRequired', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /details/i }));
    expect(screen.getByText('Placed before the agreement was required')).toBeInTheDocument();
  });

  it('showsNoAgreementLineForARowWithoutAnOrder', () => {
    mockData(page([row({ orderId: null, transactionId: 't1' })]));
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /details/i }));
    expect(screen.queryByText('No-refund agreement')).toBeNull();
  });

  it('shopLinkGoesToShopDetailAndDoesNotExpand', () => {
    renderPage();
    const link = screen.getByRole('link', { name: 'Kuber Pharma' });
    expect(link).toHaveAttribute('href', '/shops/s1');
    fireEvent.click(link);
    expect(screen.queryByText('pay_XYZ')).toBeNull();
  });

  it('modifierClickOnShopLinkIsLeftToTheBrowser', () => {
    const { container } = renderPage();
    const link = screen.getByRole('link', { name: 'Kuber Pharma' });
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '/shops/s1');
    // The row's own click handler must not run and the app must not navigate: the browser opens a new tab.
    leaveToBrowser(container);
    fireEvent.click(link, { metaKey: true });
    expect(screen.getByTestId('path').textContent).toBe('/transactions');
    expect(screen.queryByText('pay_XYZ')).toBeNull();
    leaveToBrowser(container);
    fireEvent.click(link, { ctrlKey: true });
    expect(screen.getByTestId('path').textContent).toBe('/transactions');
    fireEvent.click(link);
    expect(screen.getByTestId('path').textContent).toBe('/shops/s1');
  });

  it('filterChangeResetsPage', () => {
    renderPage('/transactions?page=2&status=PAID');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Refunded only' }));
    expect(screen.getByTestId('url').textContent).toBe('?status=PAID&refunded=true');
  });

  it('dateByToggleSetsCreated', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Created' }));
    expect(screen.getByTestId('url').textContent).toBe('?dateBy=created');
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
    exportTransactions.mockResolvedValue(new Blob(['x']));
    renderPage('/transactions?status=PAID&from=2026-11-01&to=2026-11-30');
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    await waitFor(() => expect(downloadCsv).toHaveBeenCalled());
    expect(exportTransactions).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'PAID', from: '2026-11-01', to: '2026-11-30' }),
    );
    expect(downloadCsv.mock.calls[0]?.[1]).toBe('stockkart-transactions-2026-11-01_2026-11-30.csv');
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
      renderPage('/transactions?page=2&status=PAID');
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
      expect(search).toContain('status=PAID');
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
