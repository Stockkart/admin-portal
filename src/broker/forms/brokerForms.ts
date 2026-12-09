import type {
  BrokerBankRequest,
  BrokerKycChangeRequest,
  BrokerKyc,
  BrokerKycRequest,
} from '../model/types';
import { adminErrorMessage } from '../../admin/forms/adminForms';

/** API error text as the API wrote it (never reworded); the same helper the admin screens use. */
export const brokerErrorMessage = adminErrorMessage;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function toLogin(form: { email: string; password: string }) {
  const email = form.email.trim().toLowerCase();
  if (!email || !form.password) return 'Enter your email and password.';
  return { email, password: form.password };
}

export function toEmail(value: string): string | { email: string } {
  const email = value.trim().toLowerCase();
  if (!email) return 'Enter your email address.';
  if (!EMAIL.test(email)) return 'Enter a valid email address.';
  return { email };
}

/** A new password typed twice. Length rules belong to the server; its message is shown as is. */
export function checkNewPassword(password: string, again: string): string | null {
  if (!password) return 'Enter a new password.';
  if (password !== again) return 'The passwords do not match.';
  return null;
}

const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export interface BankForm {
  holder: string;
  bank: string;
  account: string;
  ifsc: string;
}
export interface KycForm extends BankForm {
  address: string;
  qualification: string;
  aadhaar: string;
}

/** Bank fields as the API takes them, or the first problem. */
export function toBankRequest(form: BankForm): BrokerBankRequest | string {
  const bankHolderName = form.holder.trim();
  const bankName = form.bank.trim();
  const ifsc = form.ifsc.trim().toUpperCase();
  const bankAccountNumber = form.account.replace(/\s/g, '');
  if (!bankHolderName || !bankName) return 'Enter the account holder name and the bank name.';
  if (!/^\d{9,18}$/.test(bankAccountNumber)) return 'Account number must be 9 to 18 digits.';
  if (!IFSC.test(ifsc)) {
    return 'IFSC must be 11 characters: 4 letters, a zero, then 6 letters or digits.';
  }
  return { bankHolderName, bankName, bankAccountNumber, ifsc };
}

export function toKycRequest(form: KycForm): BrokerKycRequest | string {
  const address = form.address.trim();
  const qualification = form.qualification.trim();
  const aadhaarNumber = form.aadhaar.replace(/\s/g, '');
  if (!address || !qualification) return 'Enter your address and qualification.';
  if (!/^\d{12}$/.test(aadhaarNumber)) return 'Aadhaar number must be 12 digits.';
  const bank = toBankRequest(form);
  if (typeof bank === 'string') return bank;
  return { address, qualification, aadhaarNumber, ...bank };
}

/** Change form start: non-secret current values filled in; Aadhaar and account stay empty. */
export function kycFormFrom(kyc: BrokerKyc): KycForm {
  return {
    address: kyc.address ?? '',
    qualification: kyc.qualification ?? '',
    aadhaar: '',
    holder: kyc.bankHolderName ?? '',
    bank: kyc.bankName ?? '',
    account: '',
    ifsc: kyc.ifsc ?? '',
  };
}

/** Only what differs from `current`. Any bank field changed sends all four. */
export function toKycChangeRequest(
  form: KycForm,
  current: BrokerKyc,
): BrokerKycChangeRequest | string {
  const request: BrokerKycChangeRequest = {};
  const address = form.address.trim();
  const qualification = form.qualification.trim();
  if (address !== (current.address ?? '')) request.address = address;
  if (qualification !== (current.qualification ?? '')) request.qualification = qualification;
  if (form.aadhaar.trim()) {
    const aadhaarNumber = form.aadhaar.replace(/\s/g, '');
    if (!/^\d{12}$/.test(aadhaarNumber)) return 'Aadhaar number must be 12 digits.';
    request.aadhaarNumber = aadhaarNumber;
  }
  const bankChanged =
    form.account.trim() !== '' ||
    form.holder.trim() !== (current.bankHolderName ?? '') ||
    form.bank.trim() !== (current.bankName ?? '') ||
    form.ifsc.trim().toUpperCase() !== (current.ifsc ?? '');
  if (bankChanged) {
    const bank = toBankRequest(form);
    if (typeof bank === 'string') return bank;
    Object.assign(request, bank);
  }
  return Object.keys(request).length ? request : 'Change at least one detail.';
}
