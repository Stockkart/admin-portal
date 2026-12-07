// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditShopDetailResponse } from '@inventory-platform/audit/types';
import { toTransactionsApiParams, toWalletApiParams } from '../filters';
import { ShopDetailPage } from './ShopDetailPage';

const detailMock = vi.fn();
const usersMock = vi.fn();
const transactionsMock = vi.fn();
const walletMock = vi.fn();

vi.mock('@inventory-platform/api-client', () => ({
  isApiError: (e: unknown) => Boolean(e && typeof e === 'object' && 'status' in e),
}));
vi.mock('../queries/hooks', () => ({
  useAuditShopDetailQuery: (id: unknown) => detailMock(id),
  useAuditUsersQuery: (filters: unknown) => usersMock(filters),
  useAuditTransactionsQuery: (filters: unknown) => transactionsMock(filters),
  useAuditWalletQuery: (filters: unknown) => walletMock(filters),
}));

function detail(): AuditShopDetailResponse {
  return {
    shop: {
      shopId: 's1',
      shopName: 'Kuber Pharma',
      shopState: 'GJ',
      shopPhone: '9800000012',
      shopEmail: 'kuber@example.com',
      ownerName: 'Ramesh',
      ownerPhone: '9700000034',
      ownerEmail: null,
      status: 'ACTIVE',
      planCode: 'PRO',
      planName: 'Pro',
      expiresAt: '2026-12-12T05:00:00Z',
      expiryMismatch: true,
      daysLeft: 4,
      lastPaidAt: '2026-11-12T05:00:00Z',
      lastPaidAmount: 1180,
      lifetimePaid: 2360,
      lifetimePaidCash: 2000,
      lifetimePaidWallet: 360,
      walletAvailable: 150,
      activeAddOns: [],
    },
    subscriptionHistory: [
      {
        planCode: 'PRO',
        planName: 'Pro',
        termStartsAt: '2026-11-12T05:00:00Z',
        termEndsAt: '2026-12-12T05:00:00Z',
        amount: 1180,
        createdAt: '2026-11-12T05:00:00Z',
        refundedAt: null,
        paymentOrderId: 'o1',
        tag: 'PAID',
      },
      {
        planCode: 'PRO',
        planName: 'Pro',
        termStartsAt: '2026-10-12T05:00:00Z',
        termEndsAt: '2026-11-12T05:00:00Z',
        amount: 0,
        createdAt: '2026-10-12T05:00:00Z',
        refundedAt: null,
        paymentOrderId: null,
        tag: 'GRANT',
      },
      {
        planCode: 'BASIC',
        planName: 'Basic',
        termStartsAt: '2026-09-12T05:00:00Z',
        termEndsAt: '2026-10-12T05:00:00Z',
        amount: 590,
        createdAt: '2026-09-12T05:00:00Z',
        refundedAt: '2026-09-20T05:00:00Z',
        paymentOrderId: 'o0',
        tag: 'REFUNDED',
      },
    ],
    allAddOns: [
      {
        code: 'OCR',
        name: 'OCR pack',
        quantity: 1,
        grantedQuantity: 340,
        remainingCredits: 340,
        expiresAt: null,
        daysLeft: null,
        source: 'ORDER',
        active: true,
      },
      {
        code: 'SEAT',
        name: 'Extra seat',
        quantity: 2,
        grantedQuantity: 2,
        remainingCredits: null,
        expiresAt: '2026-10-01T05:00:00Z',
        daysLeft: -68,
        source: 'ADMIN',
        active: false,
        revokedAt: '2026-09-30T05:00:00Z',
      },
    ],
    referral: {
      referredBy: 'Sports King',
      referredShops: [
        {
          refereeShopName: 'Green Mart',
          rewardAmount: 100,
          status: 'CREDITED',
          createdAt: '2026-11-01T05:00:00Z',
          creditedAt: '2026-11-02T05:00:00Z',
        },
      ],
    },
    wallet: { available: 150, reserved: 20, outstandingClawback: 0 },
  };
}

const emptyPage = { entries: [], page: 0, size: 10, totalItems: 0, totalPages: 0 };

function renderPage(entry: string | { pathname: string; state: unknown } = '/shops/s1') {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/shops/:shopId" element={<ShopDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  detailMock.mockReturnValue({ data: detail(), isLoading: false, isError: false });
  usersMock.mockReturnValue({ data: { ...emptyPage, summary: {} }, isLoading: false });
  transactionsMock.mockReturnValue({ data: { ...emptyPage, totals: {} }, isLoading: false });
  walletMock.mockReturnValue({ data: { ...emptyPage, totals: {} }, isLoading: false });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ShopDetailPage', () => {
  it('historyTagsGrantAndRefunded', () => {
    renderPage();
    const history = screen.getByRole('region', { name: 'Subscription history' });
    expect(within(history).getByText('PAID')).toBeInTheDocument();
    expect(within(history).getByText('GRANT')).toBeInTheDocument();
    expect(within(history).getByText('REFUNDED')).toBeInTheDocument();
    expect(within(history).getByText(/refunded 20 Sept 2026/)).toBeInTheDocument();
  });

  it('showsHeaderFiguresFromApi', () => {
    renderPage();
    expect(screen.getByText('Kuber Pharma')).toBeInTheDocument();
    expect(screen.getByText('9800000012').closest('a')).toHaveAttribute('href', 'tel:9800000012');
    expect(screen.getByText(/4 days left/)).toBeInTheDocument();
    expect(screen.getByText('Date mismatch')).toBeInTheDocument();
    expect(screen.getByText(/₹2,360/)).toBeInTheDocument();
  });

  it('inactiveAddOnsAreMuted', () => {
    renderPage();
    const addOns = screen.getByRole('region', { name: 'Add-ons' });
    expect(within(addOns).getByText('Extra seat')).toHaveAttribute('data-muted-text');
    expect(within(addOns).getByText('OCR pack')).not.toHaveAttribute('data-muted-text');
  });

  it('referralsShowReferrerAndReferees', () => {
    renderPage();
    const referrals = screen.getByRole('region', { name: 'Referrals' });
    expect(within(referrals).getByText('Sports King')).toBeInTheDocument();
    expect(within(referrals).getByText('Green Mart')).toBeInTheDocument();
    expect(within(referrals).getByText(/only referees with a reward/i)).toBeInTheDocument();
  });

  it('ordersSectionRequestsWholeHistory', () => {
    renderPage();
    const orders = transactionsMock.mock.calls.at(-1)?.[0];
    expect(orders).toMatchObject({ shopId: 's1', dateBy: 'created', from: null, to: null });
    const sent = toTransactionsApiParams(orders);
    expect(sent.shopId).toBe('s1');
    expect(sent).not.toHaveProperty('from');
    expect(sent).not.toHaveProperty('to');

    const wallet = walletMock.mock.calls.at(-1)?.[0];
    const walletSent = toWalletApiParams(wallet);
    expect(walletSent.shopId).toBe('s1');
    expect(walletSent).not.toHaveProperty('from');
    expect(walletSent).not.toHaveProperty('to');

    expect(usersMock.mock.calls.at(-1)?.[0]).toMatchObject({ shopId: 's1' });

    expect(screen.getByRole('link', { name: 'View all in Transactions' })).toHaveAttribute(
      'href',
      '/transactions?shopId=s1&dateBy=created',
    );
    expect(screen.getByRole('link', { name: 'View all in Wallet' })).toHaveAttribute(
      'href',
      '/wallet?shopId=s1',
    );
    expect(screen.getByRole('link', { name: 'View all in Users' })).toHaveAttribute(
      'href',
      '/users?shopId=s1',
    );
  });

  it('notFoundState', () => {
    detailMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 404, message: 'Shop not found' },
    });
    renderPage();
    expect(screen.getByText('Shop not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to shops/ })).toHaveAttribute('href', '/shops');
  });

  it('backLinkPreservesListQuery', () => {
    renderPage({ pathname: '/shops/s1', state: { fromSearch: '?status=TRIAL&page=2' } });
    expect(screen.getByRole('link', { name: /Back to shops/ })).toHaveAttribute(
      'href',
      '/shops?status=TRIAL&page=2',
    );
  });

  it('linksToExistingAdminTools', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Adjust wallet' })).toHaveAttribute(
      'href',
      '/referrals',
    );
    expect(screen.getByRole('link', { name: 'Grant plan or add-ons' })).toHaveAttribute(
      'href',
      '/catalogue',
    );
  });

  it('ordersUseTheSameKindAndStatusLabelsAsTransactions', () => {
    transactionsMock.mockReturnValue({
      data: {
        ...emptyPage,
        entries: [
          {
            orderId: 'o1',
            transactionId: null,
            createdAt: '2026-11-12T05:00:00Z',
            paidAt: null,
            shopId: 's1',
            shopName: 'Kuber Pharma',
            kind: 'ADD_ON_ONLY',
            planName: null,
            itemSummary: 'OCR pack',
            amount: 500,
            refundedAmount: 0,
            netAmount: 500,
            status: 'PAYMENT_PENDING',
          },
        ],
        totalItems: 1,
        totalPages: 1,
        totals: {},
      },
      isLoading: false,
    });
    renderPage();
    const orders = screen.getByRole('region', { name: 'Orders' });
    expect(within(orders).getByText('Add-on only')).toBeInTheDocument();
    expect(within(orders).getByText('Payment pending')).toBeInTheDocument();
    expect(within(orders).queryByText('ADD_ON_ONLY')).toBeNull();
    expect(within(orders).queryByText('PAYMENT_PENDING')).toBeNull();
  });

  it('endedMembershipShowsLeftDate', () => {
    usersMock.mockReturnValue({
      data: {
        ...emptyPage,
        entries: [
          {
            userId: 'u1',
            name: 'Ravi Kumar',
            phone: null,
            email: null,
            active: true,
            inviteAccepted: true,
            createdAt: '2026-09-02T05:00:00Z',
            lastTokenIssuedAt: null,
            legacyOnly: false,
            shops: [
              {
                shopId: 's1',
                shopName: 'Kuber Pharma',
                shopState: 'GJ',
                role: 'WORKER',
                relationship: 'INVITED',
                active: false,
                joinedAt: '2026-09-02T05:00:00Z',
                endedAt: '2026-11-20T05:00:00Z',
                hrDesignation: null,
                hrEmployeeCode: null,
                customPermissions: false,
              },
            ],
          },
        ],
        totalItems: 1,
        totalPages: 1,
        summary: {},
      },
      isLoading: false,
    });
    renderPage();
    const users = screen.getByRole('region', { name: 'Users' });
    expect(within(users).getByText(/left 20 Nov 2026/)).toBeInTheDocument();
  });
});
