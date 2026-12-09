import { describe, expect, it } from 'vitest';
import { maskedKyc } from '../testing/fixtures';
import { kycFormFrom, toKycChangeRequest } from './brokerForms';

const start = kycFormFrom(maskedKyc);

describe('kycFormFrom', () => {
  it('pre-fills only non-secret values; Aadhaar and account stay empty', () => {
    expect(start).toEqual({
      address: '12 MG Road',
      qualification: 'B.Com',
      aadhaar: '',
      holder: 'Asha K',
      bank: 'HDFC',
      account: '',
      ifsc: 'HDFC0000123',
    });
  });
});

describe('toKycChangeRequest', () => {
  it('asks for a change when nothing differs', () => {
    expect(toKycChangeRequest(start, maskedKyc)).toBe('Change at least one detail.');
  });

  it('sends only the changed non-bank fields', () => {
    expect(toKycChangeRequest({ ...start, address: ' 9 Park St ' }, maskedKyc)).toEqual({
      address: '9 Park St',
    });
  });

  it('sends a new Aadhaar when typed, and checks it', () => {
    expect(toKycChangeRequest({ ...start, aadhaar: '1234' }, maskedKyc)).toBe(
      'Aadhaar number must be 12 digits.',
    );
    expect(toKycChangeRequest({ ...start, aadhaar: '1234 1234 1234' }, maskedKyc)).toEqual({
      aadhaarNumber: '123412341234',
    });
  });

  it('sends all four bank fields when any one changed', () => {
    expect(
      toKycChangeRequest(
        { ...start, bank: 'ICICI', account: '998877665544', ifsc: 'icic0000001' },
        maskedKyc,
      ),
    ).toEqual({
      bankHolderName: 'Asha K',
      bankName: 'ICICI',
      bankAccountNumber: '998877665544',
      ifsc: 'ICIC0000001',
    });
  });

  it('needs the account number when a bank field changed', () => {
    expect(toKycChangeRequest({ ...start, bank: 'ICICI' }, maskedKyc)).toBe(
      'Account number must be 9 to 18 digits.',
    );
  });

  it('needs the full bank set when only the account number is typed', () => {
    expect(toKycChangeRequest({ ...start, account: '998877665544' }, maskedKyc)).toEqual({
      bankHolderName: 'Asha K',
      bankName: 'HDFC',
      bankAccountNumber: '998877665544',
      ifsc: 'HDFC0000123',
    });
  });
});
