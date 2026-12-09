import { describe, expect, it } from 'vitest';
import type { BrokerRulesResponse } from './types';
import { normaliseRules } from './rules';

describe('normaliseRules', () => {
  it('turns null sell right lists into empty arrays and keeps the rest', () => {
    const raw = {
      brokerId: 'b1',
      poolRule: null,
      commissionRule: null,
      sellRights: null,
      effectiveSellRights: null,
      updatedAt: null,
    } as unknown as BrokerRulesResponse;
    expect(normaliseRules(raw)).toEqual({
      brokerId: 'b1',
      poolRule: null,
      commissionRule: null,
      sellRights: [],
      effectiveSellRights: [],
      updatedAt: null,
    });
  });

  it('keeps lists that are there', () => {
    const rights = [{ planCode: 'PRO', maxDiscountPercent: 15 }];
    const out = normaliseRules({
      brokerId: 'b1',
      poolRule: null,
      commissionRule: null,
      sellRights: rights,
      effectiveSellRights: rights,
      updatedAt: 'x',
    });
    expect(out.sellRights).toEqual(rights);
    expect(out.effectiveSellRights).toEqual(rights);
  });
});
