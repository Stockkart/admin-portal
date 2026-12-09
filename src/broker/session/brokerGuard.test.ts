import { describe, expect, it } from 'vitest';
import { ApiError } from '@inventory-platform/api-client';
import { brokerRedirect, brokerSessionStatus } from './brokerGuard';

const base = { hasToken: true, status: 'ready' as const };

describe('brokerRedirect', () => {
  it('sends signed-out visitors to broker sign-in', () => {
    expect(
      brokerRedirect({ area: 'app', hasToken: false, status: 'idle', pathname: '/broker' }),
    ).toBe('/broker/login');
    expect(
      brokerRedirect({ area: 'app', hasToken: true, status: 'error', pathname: '/broker' }),
    ).toBe('/broker/login');
  });

  it('waits while checking and stays when the API is unavailable', () => {
    expect(
      brokerRedirect({ area: 'app', hasToken: true, status: 'loading', pathname: '/broker' }),
    ).toBeNull();
    expect(
      brokerRedirect({ area: 'app', hasToken: true, status: 'unavailable', pathname: '/broker' }),
    ).toBeNull();
  });

  it.each(['PENDING', 'INVITED', 'REJECTED'] as const)(
    'keeps %s brokers on profile and awaiting-approval only',
    (brokerStatus) => {
      const args = { ...base, area: 'app' as const, brokerStatus };
      expect(brokerRedirect({ ...args, pathname: '/broker/profile' })).toBeNull();
      expect(brokerRedirect({ ...args, pathname: '/broker/awaiting-approval' })).toBeNull();
      expect(brokerRedirect({ ...args, pathname: '/broker/vouchers' })).toBe(
        '/broker/awaiting-approval',
      );
      expect(brokerRedirect({ ...args, pathname: '/broker/network' })).toBe(
        '/broker/awaiting-approval',
      );
    },
  );

  it.each(['APPROVED', 'SUSPENDED'] as const)('lets %s brokers through', (brokerStatus) => {
    expect(
      brokerRedirect({ ...base, area: 'app', brokerStatus, pathname: '/broker/vouchers' }),
    ).toBeNull();
  });

  it('moves signed-in brokers off sign-in to the page for their status', () => {
    expect(
      brokerRedirect({
        ...base,
        area: 'login',
        brokerStatus: 'APPROVED',
        pathname: '/broker/login',
      }),
    ).toBe('/broker');
    expect(
      brokerRedirect({
        ...base,
        area: 'login',
        brokerStatus: 'PENDING',
        pathname: '/broker/login',
      }),
    ).toBe('/broker/profile');
    expect(
      brokerRedirect({ area: 'login', hasToken: false, status: 'idle', pathname: '/broker/login' }),
    ).toBeNull();
  });
});

describe('brokerSessionStatus', () => {
  const s = { hasToken: true, hasBroker: false, error: null };
  it('maps token, broker and errors; only 401 is signed out', () => {
    expect(brokerSessionStatus({ ...s, hasToken: false })).toBe('idle');
    expect(brokerSessionStatus({ ...s, hasBroker: true })).toBe('ready');
    expect(brokerSessionStatus(s)).toBe('loading');
    expect(brokerSessionStatus({ ...s, error: new ApiError('x', { status: 401 }) })).toBe('error');
    expect(brokerSessionStatus({ ...s, error: new ApiError('x', { status: 503 }) })).toBe(
      'unavailable',
    );
  });
});
