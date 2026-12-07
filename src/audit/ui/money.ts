import { formatRupees } from '../../plan-admin/ui/planPricing';

/** A rupee amount, or a dash when the row has none. */
export const money = (amount: number | null) => (amount === null ? '—' : formatRupees(amount));
