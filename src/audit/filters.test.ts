import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PAGE_SIZE,
  parseShopsFilters,
  parseTransactionsFilters,
  parseUsersFilters,
  parseWalletFilters,
  toShopsApiParams,
  toShopsExportParams,
  toShopsSearchParams,
  toTransactionsApiParams,
  toTransactionsExportParams,
  toTransactionsSearchParams,
  toUsersApiParams,
  toUsersExportParams,
  toUsersSearchParams,
  toWalletApiParams,
  toWalletExportParams,
  toWalletSearchParams,
} from './filters';
import type {
  AuditShopsFilters,
  AuditTransactionsFilters,
  AuditUsersFilters,
  AuditWalletFilters,
} from '@inventory-platform/audit/types';

const TODAY = '2026-12-08';

describe('audit URL filters', () => {
  it('roundTripsEveryShopsFilter', () => {
    const filters = {
      q: 'kuber',
      status: 'PLAN_EXPIRED' as const,
      expiringWithinDays: 15,
      planCode: 'PRO',
      hasAddOns: true,
      includeInactive: true,
      sort: 'lastPaidAt' as const,
      page: 3,
      size: 50,
    };
    const params = toShopsSearchParams(filters);
    expect(parseShopsFilters(new URLSearchParams(params.toString()))).toEqual(filters);
  });

  it('dropsDefaultsFromTheUrl', () => {
    const shops = toShopsSearchParams(parseShopsFilters(new URLSearchParams()));
    expect(shops.toString()).toBe('');

    const parsed = parseTransactionsFilters(new URLSearchParams(), TODAY);
    expect(parsed.page).toBe(0);
    expect(parsed.size).toBe(DEFAULT_PAGE_SIZE);
    expect(parsed.dateBy).toBe('paid');
    expect(toTransactionsSearchParams(parsed, TODAY).toString()).toBe('');

    const custom = toTransactionsSearchParams({ ...parsed, from: '2026-11-01', page: 2 }, TODAY);
    expect(custom.get('from')).toBe('2026-11-01');
    expect(custom.get('page')).toBe('2');
    expect(custom.has('size')).toBe(false);
    expect(custom.has('dateBy')).toBe(false);
  });

  it('ignoresUnknownEnumValues', () => {
    const shops = parseShopsFilters(
      new URLSearchParams('status=BOGUS&sort=nope&expiringWithinDays=999&size=500&page=-2'),
    );
    expect(shops.status).toBeNull();
    expect(shops.sort).toBe('expiresAt');
    expect(shops.expiringWithinDays).toBeNull();
    expect(shops.size).toBe(100);
    expect(shops.page).toBe(0);

    const tx = parseTransactionsFilters(
      new URLSearchParams('dateBy=sideways&kind=X&status=NOPE&from=garbage'),
      TODAY,
    );
    expect(tx.dateBy).toBe('paid');
    expect(tx.kind).toBeNull();
    expect(tx.status).toBeNull();
    expect(tx.from).toBe('2026-11-09');
  });

  it('transactionsDefaultIsLast30DaysByPaid', () => {
    const tx = parseTransactionsFilters(new URLSearchParams(), TODAY);
    expect(tx.dateBy).toBe('paid');
    expect(tx.to).toBe('2026-12-08');
    expect(tx.from).toBe('2026-11-09');

    const shop = parseTransactionsFilters(new URLSearchParams('shopId=S1'), TODAY);
    expect(shop.from).toBeNull();
    expect(shop.to).toBeNull();

    const shopDated = parseTransactionsFilters(
      new URLSearchParams('shopId=S1&from=2026-12-01'),
      TODAY,
    );
    expect(shopDated.from).toBe('2026-12-01');
    expect(shopDated.to).toBe('2026-12-08');
    // A shop with the default dates written out keeps them in the URL (otherwise: whole history).
    const written = toTransactionsSearchParams(
      { ...shop, from: '2026-11-09', to: '2026-12-08' },
      TODAY,
    );
    expect(written.get('from')).toBe('2026-11-09');
  });

  it('roundTripsEveryWalletFilter', () => {
    const filters: AuditWalletFilters = {
      from: '2026-11-01',
      to: '2026-11-30',
      shopId: 's1',
      source: 'CLAWBACK',
      q: 'ref 9',
      page: 2,
      size: 50,
    };
    const params = toWalletSearchParams(filters, TODAY);
    expect(parseWalletFilters(new URLSearchParams(params.toString()), TODAY)).toEqual(filters);
  });

  it('walletDefaultsAreLeftOutAndShopKeepsWholeHistory', () => {
    const parsed = parseWalletFilters(new URLSearchParams(), TODAY);
    expect(parsed.from).toBe('2026-11-09');
    expect(toWalletSearchParams(parsed, TODAY).toString()).toBe('');
    const shop = parseWalletFilters(new URLSearchParams('shopId=s1'), TODAY);
    expect(shop.from).toBeNull();
    expect(toWalletSearchParams(shop, TODAY).toString()).toBe('shopId=s1');
  });

  it('roundTripsEveryTransactionsFilter', () => {
    const filters: AuditTransactionsFilters = {
      dateBy: 'created',
      from: '2026-11-01',
      to: '2026-11-30',
      status: 'REFUNDED',
      refunded: true,
      shopId: 's1',
      kind: 'UPGRADE',
      q: 'pay_1',
      page: 4,
      size: 100,
    };
    const params = toTransactionsSearchParams(filters, TODAY);
    expect(parseTransactionsFilters(new URLSearchParams(params.toString()), TODAY)).toEqual(
      filters,
    );
  });

  it('roundTripsEveryUsersFilter', () => {
    const filters: AuditUsersFilters = {
      q: 'ravi',
      role: 'CASHIER',
      shopId: 's1',
      active: false,
      membership: 'INVITED',
      multiShop: true,
      sort: 'name',
      page: 1,
      size: 50,
    };
    const params = toUsersSearchParams(filters);
    expect(parseUsersFilters(new URLSearchParams(params.toString()))).toEqual(filters);
  });

  it('usersDefaultsAreLeftOutOfTheUrl', () => {
    const parsed = parseUsersFilters(new URLSearchParams());
    expect(parsed.sort).toBe('createdAt');
    expect(toUsersSearchParams(parsed).toString()).toBe('');
    expect(parseUsersFilters(new URLSearchParams('active=false')).active).toBe(false);
    expect(parseUsersFilters(new URLSearchParams('role=BOGUS&membership=X')).role).toBeNull();
  });

  describe('exportParamsAreApiParamsWithoutPaging', () => {
    const withoutPaging = (params: Record<string, string>) =>
      Object.fromEntries(
        Object.entries(params).filter(([key]) => key !== 'page' && key !== 'size'),
      );

    it('shops', () => {
      const f: AuditShopsFilters = {
        ...parseShopsFilters(new URLSearchParams()),
        q: 'k',
        status: 'TRIAL',
        expiringWithinDays: 7,
        planCode: 'PRO',
        hasAddOns: false,
        includeInactive: true,
        sort: 'name',
        page: 3,
        size: 50,
      };
      expect(toShopsExportParams(f)).toEqual(withoutPaging(toShopsApiParams(f)));
      expect(toShopsExportParams(f)).not.toHaveProperty('page');
    });

    it('transactions', () => {
      const f: AuditTransactionsFilters = {
        dateBy: 'created',
        from: '2026-11-01',
        to: '2026-11-30',
        status: 'PAID',
        refunded: true,
        shopId: 's1',
        kind: 'PLAN',
        q: 'x',
        page: 3,
        size: 50,
      };
      expect(toTransactionsExportParams(f)).toEqual(withoutPaging(toTransactionsApiParams(f)));
      expect(toTransactionsExportParams(f)).not.toHaveProperty('size');
    });

    it('wallet', () => {
      const f: AuditWalletFilters = {
        from: '2026-11-01',
        to: '2026-11-30',
        shopId: 's1',
        source: 'ORDER_REFUND',
        q: 'x',
        page: 3,
        size: 50,
      };
      expect(toWalletExportParams(f)).toEqual(withoutPaging(toWalletApiParams(f)));
      expect(toWalletExportParams(f)).not.toHaveProperty('page');
    });

    it('users', () => {
      const f: AuditUsersFilters = {
        q: 'r',
        role: 'ADMIN',
        shopId: 's1',
        active: true,
        membership: 'OWNER',
        multiShop: false,
        sort: 'name',
        page: 3,
        size: 50,
      };
      expect(toUsersExportParams(f)).toEqual(withoutPaging(toUsersApiParams(f)));
      expect(toUsersExportParams(f)).not.toHaveProperty('size');
    });
  });
});
