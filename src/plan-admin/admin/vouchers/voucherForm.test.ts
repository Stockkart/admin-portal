import { describe, expect, it } from 'vitest';
import type { AdminVoucher } from '@inventory-platform/plan/types';
import {
  TARGET_OPTIONS,
  completeCut,
  describeVoucherCut,
  describeVoucherTarget,
  parseCutValue,
  withPlan,
  describeVoucherValue,
  parseVoucherValue,
  voucherListFilters,
  emptyVoucherForm,
  isLastVoucherPage,
  toGenerateRequest,
  toUpdateRequest,
  typeOptionsFor,
  voucherEditState,
  voucherUsage,
  withTarget,
} from './voucherForm';
import { endOfDayIst, fromIstDateTime, istDateTime, istDay, startOfDayIst } from '../dates';

const voucher = (over: Partial<AdminVoucher> = {}): AdminVoucher => ({
  id: 'v1',
  code: 'WELCOME-1',
  target: 'ADD_ON',
  addOnCode: 'EXTRA_SEAT',
  planCode: null,
  planName: null,
  type: 'PERCENT_OFF',
  value: 20,
  quantity: 1,
  maxRedemptions: 10,
  reservedCount: 1,
  redemptionCount: 3,
  singleUsePerShop: true,
  issuedToShopId: null,
  validFrom: '2026-09-30T18:30:00.000Z',
  validTo: '2026-10-31T18:29:59.000Z',
  active: true,
  note: 'Launch',
  batchId: null,
  createdByUserId: 'u1',
  createdAt: '2026-09-27T00:00:00.000Z',
  ...over,
});

describe('IST dates', () => {
  it('maps a calendar day to its IST start and end', () => {
    expect(startOfDayIst('2026-10-01')).toBe('2026-09-30T18:30:00.000Z');
    expect(endOfDayIst('2026-10-31')).toBe('2026-10-31T18:29:59.000Z');
  });

  it('reads an instant back as its IST day and time', () => {
    expect(istDay('2026-09-30T18:30:00.000Z')).toBe('2026-10-01');
    expect(istDay(null)).toBe('');
    expect(istDateTime('2026-09-30T18:30:00.000Z')).toBe('2026-10-01T00:00');
    expect(fromIstDateTime('2026-10-01T00:00')).toBe('2026-09-30T18:30:00.000Z');
  });
});

describe('toGenerateRequest', () => {
  it('builds a single free add-on voucher without a value', () => {
    const result = toGenerateRequest({ ...emptyVoucherForm('EXTRA_SEAT'), code: 'welcome-1' });
    expect(result).toEqual({
      ok: true,
      request: expect.objectContaining({
        code: 'WELCOME-1',
        addOnCode: 'EXTRA_SEAT',
        type: 'FREE_ADDON',
        value: undefined,
        quantity: 1,
        maxRedemptions: 1,
      }),
    });
  });

  it('builds a batch with the prefix and IST validity window', () => {
    const result = toGenerateRequest({
      ...emptyVoucherForm('EXTRA_SEAT'),
      mode: 'batch',
      count: '50',
      prefix: 'diwali',
      type: 'FLAT_OFF',
      value: '99.5',
      maxRedemptions: '',
      validFrom: '2026-10-01',
      validTo: '2026-10-31',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request).toMatchObject({
      count: 50,
      prefix: 'DIWALI',
      value: 99.5,
      maxRedemptions: undefined,
      validFrom: '2026-09-30T18:30:00.000Z',
      validTo: '2026-10-31T18:29:59.000Z',
    });
    expect(result.request.code).toBeUndefined();
  });

  it('reports every rule the server would reject', () => {
    const result = toGenerateRequest({
      ...emptyVoucherForm(),
      mode: 'batch',
      count: '501',
      prefix: 'TOO-LONG-PREFIX',
      type: 'PERCENT_OFF',
      value: '120',
      quantity: '0',
      maxRedemptions: 'x',
      validFrom: '2026-10-10',
      validTo: '2026-10-01',
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(
      ['addOnCode', 'count', 'maxRedemptions', 'prefix', 'quantity', 'validTo', 'value'].sort(),
    );
  });

  it('rejects a malformed chosen code', () => {
    const result = toGenerateRequest({ ...emptyVoucherForm('EXTRA_SEAT'), code: 'AB' });
    expect(result.ok).toBe(false);
  });
});

describe('toUpdateRequest', () => {
  it('always sends all three fields because the server replaces them', () => {
    const v = voucher();
    expect(toUpdateRequest(v, voucherEditState(v))).toEqual({
      ok: true,
      request: { validTo: v.validTo, maxRedemptions: 10, note: 'Launch' },
    });
    expect(toUpdateRequest(v, { validTo: '', maxRedemptions: '', note: ' ' })).toEqual({
      ok: true,
      request: { validTo: null, maxRedemptions: null, note: null },
    });
  });

  it('keeps the cap at or above the slots already taken', () => {
    const result = toUpdateRequest(voucher(), {
      ...voucherEditState(voucher()),
      maxRedemptions: '3',
    });
    expect(result).toEqual({ ok: false, error: expect.stringContaining('4 uses') });
  });

  it('keeps the end date after the start', () => {
    const result = toUpdateRequest(voucher(), {
      ...voucherEditState(voucher()),
      validTo: '2026-09-29',
    });
    expect(result.ok).toBe(false);
  });
});

describe('display helpers', () => {
  it('describes the discount and usage', () => {
    expect(describeVoucherValue({ type: 'FREE_ADDON', value: null })).toBe('Free');
    expect(describeVoucherValue({ type: 'PERCENT_OFF', value: 20 })).toBe('20% off');
    expect(describeVoucherValue({ type: 'FLAT_OFF', value: 1500 })).toBe('₹1,500.00 off');
    expect(describeVoucherValue({ type: 'PERCENT_OFF', value: 0 })).toBe('No discount');
    expect(describeVoucherValue({ type: 'FLAT_OFF', value: 0 })).toBe('No discount');
    expect(voucherUsage(voucher())).toBe('3 / 10 (+1 held)');
    expect(voucherUsage(voucher({ maxRedemptions: null, reservedCount: 0 }))).toBe('3');
  });
});

describe('plan target', () => {
  const planForm = (over = {}) => ({
    ...emptyVoucherForm('', 'STARTER'),
    type: 'FLAT_OFF' as const,
    value: '1000',
    ...over,
  });

  it('planFormSendsPlanFieldsOnly', () => {
    const result = toGenerateRequest(planForm());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request).toMatchObject({
      target: 'PLAN',
      planCode: 'STARTER',
      type: 'FLAT_OFF',
      value: 1000,
    });
    expect(result.request).not.toHaveProperty('addOnCode');
    expect(result.request).not.toHaveProperty('quantity');
  });

  it('planFormNeedsPlan', () => {
    const result = toGenerateRequest(planForm({ planCode: '' }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors)).toEqual(['planCode']);
  });

  it('ignores a stale quantity and add-on code on a plan form', () => {
    const result = toGenerateRequest(planForm({ quantity: '0', addOnCode: 'X' }));
    expect(result.ok).toBe(true);
  });

  it('add-on form sends target and no plan code', () => {
    const result = toGenerateRequest({ ...emptyVoucherForm('EXTRA_SEAT'), planCode: 'STARTER' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request.target).toBe('ADD_ON');
    expect(result.request).not.toHaveProperty('planCode');
  });

  it('switchingTargetDropsFreeType', () => {
    expect(typeOptionsFor('PLAN').map((o) => o.value)).toEqual(['PERCENT_OFF', 'FLAT_OFF']);
    expect(typeOptionsFor('ADD_ON').map((o) => o.value)).toContain('FREE_ADDON');
    expect(TARGET_OPTIONS).toEqual([
      { value: 'ADD_ON', label: 'Add-on' },
      { value: 'PLAN', label: 'Plan' },
    ]);
  });

  it('withTarget resets the type and clears the other code', () => {
    const toPlan = withTarget({ ...emptyVoucherForm('EXTRA_SEAT'), value: '5' }, 'PLAN');
    expect(toPlan).toMatchObject({
      target: 'PLAN',
      type: 'PERCENT_OFF',
      addOnCode: '',
      planCode: '',
    });
    const keep = withTarget({ ...toPlan, planCode: 'STARTER', type: 'FLAT_OFF' }, 'PLAN');
    expect(keep).toMatchObject({ planCode: 'STARTER', type: 'FLAT_OFF' });
    const toAddOn = withTarget({ ...toPlan, planCode: 'STARTER' }, 'ADD_ON');
    expect(toAddOn).toMatchObject({ target: 'ADD_ON', type: 'FREE_ADDON', planCode: '' });
  });

  it('describes the target', () => {
    expect(
      describeVoucherTarget(voucher({ target: 'PLAN', planCode: 'STARTER', planName: 'Starter' })),
    ).toBe('Plan: Starter');
    expect(
      describeVoucherTarget(voucher({ target: 'PLAN', planCode: 'STARTER', planName: null })),
    ).toBe('Plan: STARTER');
    expect(
      describeVoucherTarget(voucher(), (c) => (c === 'EXTRA_SEAT' ? 'SMS pack' : undefined)),
    ).toBe('Add-on: SMS pack');
    expect(describeVoucherTarget(voucher())).toBe('Add-on: EXTRA_SEAT');
  });
});

describe('parseVoucherValue', () => {
  it('accepts a positive amount and a percent up to 100', () => {
    expect(parseVoucherValue('FLAT_OFF', '1500')).toEqual({ ok: true, value: 1500 });
    expect(parseVoucherValue('PERCENT_OFF', '100')).toEqual({ ok: true, value: 100 });
  });

  it('rejects empty and zero', () => {
    for (const input of ['', ' ', '0', '0.00']) {
      expect(parseVoucherValue('FLAT_OFF', input)).toEqual({
        ok: false,
        error: 'Enter a value above 0.',
      });
    }
  });

  it('accepts at most two decimals and nothing Number() alone would let through', () => {
    expect(parseVoucherValue('FLAT_OFF', ' 99.50 ')).toEqual({ ok: true, value: 99.5 });
    for (const input of ['-5', 'abc', '1e3', '0x10', '12.345', '1,500', '.5', 'Infinity']) {
      expect(parseVoucherValue('FLAT_OFF', input)).toEqual({
        ok: false,
        error: 'Enter a number like 1500 or 99.50.',
      });
    }
  });

  it('rejects a percent above 100 but allows that as a flat amount', () => {
    expect(parseVoucherValue('PERCENT_OFF', '101')).toEqual({ ok: false, error: 'At most 100%.' });
    expect(parseVoucherValue('FLAT_OFF', '101')).toEqual({ ok: true, value: 101 });
  });
});

describe('voucherListFilters', () => {
  it('sends the add-on only when the target is not Plan', () => {
    expect(voucherListFilters('X', '')).toEqual({ target: undefined, addOnCode: 'X' });
    expect(voucherListFilters('X', 'ADD_ON')).toEqual({ target: 'ADD_ON', addOnCode: 'X' });
    expect(voucherListFilters('X', 'PLAN')).toEqual({ target: 'PLAN', addOnCode: undefined });
  });

  it('sends nothing for the all-all view', () => {
    expect(voucherListFilters('', '')).toEqual({ target: undefined, addOnCode: undefined });
  });
});

describe('isLastVoucherPage', () => {
  it('treats a short page as the last one', () => {
    expect(isLastVoucherPage(0)).toBe(true);
    expect(isLastVoucherPage(99)).toBe(true);
    expect(isLastVoucherPage(100)).toBe(false);
    expect(isLastVoucherPage(3, 3)).toBe(false);
  });
});

describe('broker cut', () => {
  const hr = (over = {}) => ({
    ...emptyVoucherForm('', 'HR_TEAM'),
    type: 'FLAT_OFF' as const,
    value: '100',
    ...over,
  });
  const cut = { cutBrokerId: 'b1', cutValue: '10' };

  it('sends the three cut fields together and never a brokerId', () => {
    const result = toGenerateRequest(hr(cut));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.request).toMatchObject({ cutBrokerId: 'b1', cutType: 'PERCENT', cutValue: 10 });
    expect(result.request).not.toHaveProperty('brokerId');
  });

  it('sends no cut field without a cut', () => {
    const result = toGenerateRequest(hr({ cutType: 'FLAT' }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    for (const key of ['cutBrokerId', 'cutType', 'cutValue']) {
      expect(result.request).not.toHaveProperty(key);
    }
  });

  it('needs both the broker and the value', () => {
    expect(toGenerateRequest(hr({ cutBrokerId: 'b1' }))).toEqual({
      ok: false,
      errors: { cutValue: 'Enter a value above 0.' },
    });
    expect(toGenerateRequest(hr({ cutValue: '10' }))).toEqual({
      ok: false,
      errors: { cutBrokerId: 'Choose a broker.' },
    });
  });

  it('sends an empty or zero discount as 0 only with a cut', () => {
    for (const value of ['', '0']) {
      const result = toGenerateRequest(hr({ ...cut, value }));
      expect(result.ok && result.request.value).toBe(0);
      expect(toGenerateRequest(hr({ value })).ok).toBe(false);
    }
    expect(toGenerateRequest(hr({ ...cut, value: 'abc' })).ok).toBe(false);
  });

  it('accepts what the API accepts as a cut value', () => {
    expect(parseCutValue('PERCENT', '12.345678')).toEqual({ ok: true, value: 12.345678 });
    expect(parseCutValue('PERCENT', '100.5')).toEqual({ ok: false, error: 'At most 100%.' });
    expect(parseCutValue('PERCENT', '0').ok).toBe(false);
    expect(parseCutValue('FLAT', '500.50')).toEqual({ ok: true, value: 500.5 });
    expect(parseCutValue('FLAT', '500.505').ok).toBe(false);
  });

  it('says what a cut value may be', () => {
    for (const input of ['-5', 'abc', '1.1234567']) {
      expect(parseCutValue('PERCENT', input)).toEqual({
        ok: false,
        error: 'Enter a number above 0. Up to 6 decimals.',
      });
    }
    for (const input of ['-5', 'abc', '1.005']) {
      expect(parseCutValue('FLAT', input)).toEqual({
        ok: false,
        error: 'Enter a number above 0. Up to 2 decimals.',
      });
    }
  });

  it('is cleared by changing to a plan that is not HR, or to an add-on', () => {
    const form = hr({ ...cut, cutType: 'FLAT' });
    const empty = { cutBrokerId: '', cutType: 'PERCENT', cutValue: '' };
    expect(withPlan(form, 'STARTER', false)).toMatchObject({ planCode: 'STARTER', ...empty });
    expect(withPlan(form, 'HR_PRO', true)).toMatchObject({ planCode: 'HR_PRO', ...cut });
    expect(withTarget(form, 'ADD_ON')).toMatchObject(empty);
    expect(completeCut(withTarget(form, 'ADD_ON'))).toBeNull();
  });

  it('describes the broker and cut of a listed voucher', () => {
    const paid = { cutBrokerId: 'b1', cutBrokerName: 'Test Broker' };
    expect(describeVoucherCut(voucher({ ...paid, cutType: 'PERCENT', cutValue: 10 }))).toBe(
      'Broker cut: Test Broker · 10%',
    );
    expect(describeVoucherCut(voucher({ ...paid, cutType: 'FLAT', cutValue: 500 }))).toBe(
      'Broker cut: Test Broker · ₹500.00',
    );
    expect(describeVoucherCut(voucher())).toBeNull();
  });
});
