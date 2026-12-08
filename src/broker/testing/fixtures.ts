import type { BrokerResponse } from '../model/types';

export function me(over: Partial<BrokerResponse> = {}): BrokerResponse {
  return {
    id: 'me1',
    email: 'asha@x.in',
    name: 'Asha',
    phone: '9800000001',
    status: 'APPROVED',
    statusReason: null,
    parentBrokerId: null,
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
