import { describe, expect, it } from 'vitest';
import type { PlanVoucherPreviewResponse } from '@inventory-platform/plan/types';
import {
  describeBrokerCutPreview,
  describePlanVoucherPreview,
  previewRequestFor,
} from './planVoucherPreview';
import { emptyVoucherForm } from './voucherForm';

const preview = (over: Partial<PlanVoucherPreviewResponse> = {}): PlanVoucherPreviewResponse => ({
  planCode: 'STARTER',
  planName: 'Starter',
  price: 7999,
  discount: 1000,
  priceAfter: 6999,
  basePrice: 4999,
  floor: 4999,
  maxFlat: 3000,
  maxPercent: 37.5,
  allowed: true,
  message: null,
  cutAmount: null,
  cutMax: null,
  cutAllowed: null,
  cutMessage: null,
  ...over,
});

describe('describePlanVoucherPreview', () => {
  it('writes the price line from the API figures', () => {
    expect(describePlanVoucherPreview(preview())).toEqual({
      text: 'Starter ₹7,999.00 → ₹6,999.00 · base ₹4,999.00 · max ₹3,000.00 off (37.50%)',
      allowed: true,
    });
  });

  it('falls back to the minimum when the plan has no base price', () => {
    const { text } = describePlanVoucherPreview(preview({ basePrice: null, floor: 1 }));
    expect(text).toBe('Starter ₹7,999.00 → ₹6,999.00 · minimum ₹1.00 · max ₹3,000.00 off (37.50%)');
  });

  it('leaves out the max when the API sent none', () => {
    const { text } = describePlanVoucherPreview(preview({ maxFlat: null, maxPercent: null }));
    expect(text).toBe('Starter ₹7,999.00 → ₹6,999.00 · base ₹4,999.00');
  });

  it('shows the max without a percent when the API sent none', () => {
    const { text } = describePlanVoucherPreview(preview({ maxPercent: null }));
    expect(text).toBe('Starter ₹7,999.00 → ₹6,999.00 · base ₹4,999.00 · max ₹3,000.00 off');
  });

  it('leaves out base and minimum when the API sent neither', () => {
    const { text } = describePlanVoucherPreview(
      preview({ basePrice: null, floor: null, maxFlat: null, maxPercent: null }),
    );
    expect(text).toBe('Starter ₹7,999.00 → ₹6,999.00');
  });

  it('shows the API message when not allowed', () => {
    const result = describePlanVoucherPreview(
      preview({ allowed: false, message: 'Discount exceeds the maximum of ₹3,000.' }),
    );
    expect(result).toEqual({ text: 'Discount exceeds the maximum of ₹3,000.', allowed: false });
  });
});

describe('previewRequestFor', () => {
  const plan = { ...emptyVoucherForm('', 'STARTER'), type: 'FLAT_OFF' as const, value: '1000' };

  it('builds a request once plan, type and value are usable', () => {
    expect(previewRequestFor(plan)).toEqual({ planCode: 'STARTER', type: 'FLAT_OFF', value: 1000 });
  });

  it('is null for add-on vouchers, no plan or a bad value', () => {
    expect(previewRequestFor(emptyVoucherForm('EXTRA_SEAT'))).toBeNull();
    expect(previewRequestFor({ ...plan, planCode: '' })).toBeNull();
    expect(previewRequestFor({ ...plan, value: '' })).toBeNull();
    expect(previewRequestFor({ ...plan, value: '0' })).toBeNull();
    expect(previewRequestFor({ ...plan, type: 'PERCENT_OFF', value: '101' })).toBeNull();
  });
});

describe('broker cut preview', () => {
  const plan = { ...emptyVoucherForm('', 'HR_TEAM'), type: 'FLAT_OFF' as const, value: '' };
  const cut = { ...plan, cutBrokerId: 'b1', cutValue: '10' };

  it('asks with the whole cut and an empty discount as 0', () => {
    expect(previewRequestFor(cut)).toEqual({
      planCode: 'HR_TEAM',
      type: 'FLAT_OFF',
      value: 0,
      cutBrokerId: 'b1',
      cutType: 'PERCENT',
      cutValue: 10,
    });
  });

  it('sends none of a half-filled cut', () => {
    expect(previewRequestFor({ ...cut, value: '5', cutBrokerId: '' })).toEqual({
      planCode: 'HR_TEAM',
      type: 'FLAT_OFF',
      value: 5,
    });
    expect(previewRequestFor({ ...cut, cutValue: '' })).toBeNull();
  });

  it('shows the API amounts as returned', () => {
    const answer = preview({ cutAllowed: true, cutAmount: 123.45, cutMax: 999 });
    expect(describeBrokerCutPreview(answer, true)).toEqual({
      text: 'Broker gets ₹123.45 · most allowed ₹999.00',
      allowed: true,
    });
  });

  it('shows the API message when the cut is not allowed', () => {
    const refused = preview({ cutAllowed: false, cutMessage: 'Too much.', cutAmount: 1 });
    expect(describeBrokerCutPreview(refused, true)).toEqual({ text: 'Too much.', allowed: false });
  });

  it('does not allow a cut the API did not check', () => {
    expect(describeBrokerCutPreview(preview(), true)).toEqual({
      text: 'Could not check the broker cut. Try again.',
      allowed: false,
    });
  });

  it('says nothing when no cut was asked for', () => {
    expect(describeBrokerCutPreview(preview(), false)).toBeNull();
  });
});
