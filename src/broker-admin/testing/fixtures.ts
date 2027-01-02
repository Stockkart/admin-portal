import type { AdminCourseSection } from '../model/course.types';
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

/** A stored course section as the admin API returns it: two videos and a two-question quiz. */
export function courseSection(over: Partial<AdminCourseSection> = {}): AdminCourseSection {
  return {
    id: 's1',
    title: 'Getting started',
    description: 'What StockKart is.',
    sortOrder: 1,
    active: true,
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
      },
      {
        id: 'l2',
        title: 'Meet the shop owner',
        description: null,
        durationSec: null,
        media: { sources: [], posterUrl: null },
      },
    ],
    quiz: {
      questions: [
        {
          id: 'q1',
          text: 'Who buys a plan?',
          options: ['The shop', 'The broker'],
          correctIndex: 0,
        },
        {
          id: 'q2',
          text: 'When are you paid?',
          options: ['Never', 'After the sale', 'Daily'],
          correctIndex: 1,
        },
      ],
    },
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    updatedByAdminId: 'a1',
    ...over,
  };
}
