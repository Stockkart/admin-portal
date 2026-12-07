// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditUserDetailResponse } from '@inventory-platform/audit/types';
import { UserDetailPage } from './UserDetailPage';

const queryMock = vi.fn();

vi.mock('@inventory-platform/api-client', () => ({
  isApiError: (e: unknown) => Boolean(e && typeof e === 'object' && 'status' in e),
}));
vi.mock('../queries/hooks', () => ({ useAuditUserDetailQuery: (id: unknown) => queryMock(id) }));

function detail(): AuditUserDetailResponse {
  return {
    user: {
      userId: 'u1',
      name: 'Sita Devi',
      phone: '9700000034',
      email: 'sita@example.com',
      active: true,
      inviteAccepted: true,
      createdAt: '2026-10-11T05:00:00Z',
      lastTokenIssuedAt: null,
      legacyOnly: false,
      shops: [
        {
          shopId: 's1',
          shopName: 'Kuber Pharma',
          shopState: 'GJ',
          role: 'CASHIER',
          relationship: 'INVITED',
          active: true,
          joinedAt: '2026-10-11T05:00:00Z',
          endedAt: null,
          hrDesignation: 'Pharmacist',
          hrEmployeeCode: 'EMP-004',
          customPermissions: true,
        },
      ],
    },
    pendingInvitations: [
      {
        invitationId: 'i1',
        shopId: 's2',
        shopName: 'Sports King',
        inviterUserId: 'u9',
        inviterName: 'Owner Two',
        inviteeUserId: 'u1',
        inviteeEmail: 'sita@example.com',
        inviteeName: 'Sita Devi',
        role: 'WORKER',
        status: 'PENDING',
        createdAt: '2026-12-01T05:00:00Z',
        expiresAt: '2026-12-15T05:00:00Z',
        acceptedAt: null,
        rejectedAt: null,
      },
    ],
    pendingJoinRequests: [
      {
        requestId: 'r1',
        shopId: 's3',
        shopName: 'Green Mart',
        userId: 'u1',
        userEmail: 'sita@example.com',
        userName: 'Sita Devi',
        requestedRole: 'CASHIER',
        status: 'PENDING',
        message: 'Please add me',
        createdAt: '2026-12-02T05:00:00Z',
        reviewedAt: null,
        reviewedBy: null,
      },
    ],
  };
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/users/u1']}>
      <Routes>
        <Route path="/users/:userId" element={<UserDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  queryMock.mockReturnValue({ data: detail(), isLoading: false, isError: false });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('UserDetailPage', () => {
  it('detailShowsPendingInvites', () => {
    renderPage();
    expect(screen.getByText('Sports King')).toBeInTheDocument();
    expect(screen.getByText(/expires 15 Dec 2026/)).toBeInTheDocument();
    expect(screen.getByText('Green Mart')).toBeInTheDocument();
    expect(screen.getByText('Please add me')).toBeInTheDocument();
  });

  it('showsContactAndCustomPermissionFlag', () => {
    renderPage();
    expect(screen.getByText('9700000034').closest('a')).toHaveAttribute('href', 'tel:9700000034');
    expect(screen.getByText('sita@example.com')).toBeInTheDocument();
    expect(screen.getByText('Custom permissions')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kuber Pharma' })).toHaveAttribute('href', '/shops/s1');
  });

  it('detailNotFound', () => {
    queryMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { status: 404, message: 'User not found' },
    });
    renderPage();
    expect(screen.getByText('User not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to users/ })).toHaveAttribute('href', '/users');
  });
});
