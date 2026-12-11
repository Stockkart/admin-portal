import type { BrokerResponse } from '../model/types';

export function broker(over: Partial<BrokerResponse> = {}): BrokerResponse {
  return {
    id: 'b1',
    email: 'asha@x.in',
    name: 'Asha',
    phone: '9800000001',
    status: 'PENDING',
    statusReason: null,
    parentBrokerId: null,
    level: 0,
    withdrawalsBlocked: false,
    kyc: {
      address: '12 MG Road',
      qualification: 'B.Com',
      aadhaarMasked: 'XXXX-XXXX-1234',
      bankHolderName: 'Asha K',
      bankName: 'HDFC',
      bankAccountMasked: '••••6621',
      ifsc: 'HDFC0000123',
      submittedAt: '2026-12-01T10:00:00Z',
    },
    ...over,
  };
}
