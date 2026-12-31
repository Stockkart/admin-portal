import { describe, expect, it } from 'vitest';
import { partLabel } from './partLabel';

describe('partLabel', () => {
  it('calls a voucher cut "Voucher commission" and leaves other parts alone', () => {
    expect(partLabel('VOUCHER_CUT')).toBe('Voucher commission');
    expect(partLabel('MARGIN')).toBe('MARGIN');
  });
});
