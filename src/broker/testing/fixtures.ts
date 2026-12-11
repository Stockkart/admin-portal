import type { BrokerResponse, KycChangeResponse } from '../model/types';

export function me(over: Partial<BrokerResponse> = {}): BrokerResponse {
  return {
    id: 'me1',
    email: 'asha@x.in',
    name: 'Asha',
    phone: '9800000001',
    status: 'APPROVED',
    statusReason: null,
    parentBrokerId: null,
    level: 0,
    withdrawalsBlocked: false,
    kyc: null,
    ...over,
  };
}

export const maskedKyc = {
  address: '12 MG Road',
  qualification: 'B.Com',
  aadhaarMasked: 'XXXX-XXXX-1234',
  bankHolderName: 'Asha K',
  bankName: 'HDFC',
  bankAccountMasked: '••••6621',
  ifsc: 'HDFC0000123',
  submittedAt: '2026-12-01T10:00:00Z',
};

/** A pending bank-only request, as the API returns it. */
export function kycChange(over: Partial<KycChangeResponse> = {}): KycChangeResponse {
  return {
    id: 'c1',
    brokerId: 'b1',
    brokerName: 'Asha',
    status: 'PENDING',
    rejectReason: null,
    requestedAt: '2026-12-01T10:00:00Z',
    decidedAt: null,
    address: null,
    qualification: null,
    aadhaarMasked: null,
    holderName: 'Asha K',
    bankName: 'ICICI',
    accountMasked: '••••9999',
    ifsc: 'ICIC0000001',
    currentAddress: '12 MG Road',
    currentQualification: 'B.Com',
    currentAadhaarMasked: 'XXXX-XXXX-1234',
    currentHolderName: 'Asha K',
    currentBankName: 'HDFC',
    currentAccountMasked: '••••6621',
    currentIfsc: 'HDFC0000123',
    ...over,
  };
}
