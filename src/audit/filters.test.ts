import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PAGE_SIZE,
  parseShopsFilters,
  parseTransactionsFilters,
  toShopsSearchParams,
  toTransactionsSearchParams,
} from './filters';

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
});
