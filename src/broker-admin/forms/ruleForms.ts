import type { CommissionRule, PoolRule } from '../model/types';

/** A percent typed into a field: 0 to 100, decimals allowed. Null when empty, negative, over 100 or not a number. */
export function parsePercent(text: string): number | null {
  if (text.trim() === '') return null;
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
}

const range = (label: string) => `${label} must be between 0 and 100.`;

/** The pool the top-level broker gets: margin share, and the payment and training bonus shares. */
export function toPoolRule(text: Record<keyof PoolRule, string>): PoolRule | string {
  const marginPct = parsePercent(text.marginPct);
  const paymentBonusPct = parsePercent(text.paymentBonusPct);
  const trainingBonusPct = parsePercent(text.trainingBonusPct);
  if (marginPct === null) return range('Margin');
  if (paymentBonusPct === null) return range('Payment bonus');
  if (trainingBonusPct === null) return range('Training bonus');
  if (paymentBonusPct + trainingBonusPct > 100) {
    return 'Payment bonus and training bonus together cannot exceed 100.';
  }
  return { marginPct, paymentBonusPct, trainingBonusPct };
}

/** The cuts a broker passes to a child, each 0 to 100. */
export function toCommissionRule(
  text: Record<keyof CommissionRule, string>,
): CommissionRule | string {
  const marginCut = parsePercent(text.marginCut);
  const paymentCut = parsePercent(text.paymentCut);
  const trainingCut = parsePercent(text.trainingCut);
  if (marginCut === null) return range('Margin cut');
  if (paymentCut === null) return range('Payment cut');
  if (trainingCut === null) return range('Training cut');
  return { marginCut, paymentCut, trainingCut };
}

export const toText = (n: number | null | undefined) =>
  n === null || n === undefined ? '' : String(n);

export { range as percentRangeMessage };
