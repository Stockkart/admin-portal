import type { CourseResponse } from '../model/course.types';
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

/** A course with two sections: two videos and a two-question quiz, then one video and no quiz. */
export function course(over: Partial<CourseResponse> = {}): CourseResponse {
  return {
    sections: [
      {
        id: 's1',
        title: 'Getting started',
        description: 'What StockKart is.',
        lessons: [
          {
            id: 'l1',
            title: 'Welcome',
            description: 'A short hello.',
            durationSec: 240,
            media: {
              sources: [
                { url: 'https://media.stockkart.co.in/course/welcome-720.mp4', height: 720 },
                { url: 'https://media.stockkart.co.in/course/welcome-1080.mp4', height: 1080 },
              ],
              posterUrl: 'https://media.stockkart.co.in/course/welcome.jpg',
            },
            watched: true,
          },
          {
            id: 'l2',
            title: 'Meet the shop owner',
            description: 'How to open the talk.',
            durationSec: 200,
            media: {
              sources: [{ url: 'https://media.stockkart.co.in/course/meet-720.mp4', height: 720 }],
              posterUrl: null,
            },
            watched: false,
          },
        ],
        quiz: {
          questions: [
            { id: 'q1', text: 'Who buys a plan?', options: ['The shop', 'The broker'] },
            { id: 'q2', text: 'When are you paid?', options: ['Never', 'After the sale', 'Daily'] },
          ],
          result: null,
        },
      },
      {
        id: 's2',
        title: 'Closing the sale',
        description: null,
        lessons: [
          {
            id: 'l3',
            title: 'Using vouchers',
            description: null,
            durationSec: null,
            media: {
              sources: [{ url: 'https://media.stockkart.co.in/course/vouchers.mp4', height: 1080 }],
              posterUrl: null,
            },
            watched: false,
          },
        ],
        quiz: { questions: [], result: null },
      },
    ],
    totals: { lessons: 3, watched: 1 },
    ...over,
  };
}
