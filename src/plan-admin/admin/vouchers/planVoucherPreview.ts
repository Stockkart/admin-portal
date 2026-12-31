import type {
  PlanVoucherPreviewRequest,
  PlanVoucherPreviewResponse,
} from '@inventory-platform/plan/types';
import { formatRupees } from '../../ui/planPricing';
import { completeCut, parseVoucherValue, type VoucherFormState } from './voucherForm';

/** The request the preview needs, or null while the form cannot be priced yet. */
export function previewRequestFor(form: VoucherFormState): PlanVoucherPreviewRequest | null {
  if (form.target !== 'PLAN' || !form.planCode || form.type === 'FREE_ADDON') return null;
  const cut = completeCut(form);
  const typed = cut ? form.value.trim() || '0' : form.value;
  const parsed = parseVoucherValue(form.type, typed, cut !== null);
  if (!parsed.ok) return null;
  return { planCode: form.planCode, type: form.type, value: parsed.value, ...cut };
}

export interface PlanVoucherPreviewLine {
  text: string;
  allowed: boolean;
}

/** Every figure comes from the API; this only joins them into one line. */
export function describePlanVoucherPreview(
  preview: PlanVoucherPreviewResponse,
): PlanVoucherPreviewLine {
  if (!preview.allowed)
    return { text: preview.message ?? 'This voucher is not allowed.', allowed: false };
  const parts = [
    `${preview.planName} ${formatRupees(preview.price)} → ${formatRupees(preview.priceAfter)}`,
  ];
  if (preview.basePrice != null) parts.push(`base ${formatRupees(preview.basePrice)}`);
  else if (preview.floor != null) parts.push(`minimum ${formatRupees(preview.floor)}`);
  if (preview.maxFlat != null) {
    const percent = preview.maxPercent != null ? ` (${preview.maxPercent.toFixed(2)}%)` : '';
    parts.push(`max ${formatRupees(preview.maxFlat)} off${percent}`);
  }
  return { text: parts.join(' · '), allowed: true };
}

/**
 * The broker's side of the preview, as the API answered it; null when no cut was asked for. Only an
 * explicit yes allows a cut.
 */
export function describeBrokerCutPreview(
  preview: PlanVoucherPreviewResponse,
  askedForCut: boolean,
): PlanVoucherPreviewLine | null {
  if (!askedForCut) return null;
  if (preview.cutAllowed !== true)
    return {
      text: preview.cutMessage ?? 'Could not check the broker cut. Try again.',
      allowed: false,
    };
  return {
    text: `Broker gets ${formatRupees(preview.cutAmount ?? 0)} · most allowed ${formatRupees(
      preview.cutMax ?? 0,
    )}`,
    allowed: true,
  };
}
