import { createApiClient } from '@inventory-platform/api-client';
import type { ApiResponse } from '@inventory-platform/contracts';
import { BROKER_TOKEN_STORAGE_KEY, clearBrokerToken } from '../session/brokerToken';
import type {
  BrokerAcceptInviteRequest,
  BrokerBalance,
  BrokerChangePasswordRequest,
  BrokerInviteRequest,
  BrokerKycChangeRequest,
  BrokerKycRequest,
  BrokerLoginRequest,
  BrokerLoginResponse,
  BrokerNotice,
  BrokerResetPasswordRequest,
  BrokerResponse,
  BrokerRulesResponse,
  BrokerTreeNode,
  BrokerVoucherCreateRequest,
  BrokerVoucherPreviewRequest,
  BrokerVoucherPreviewResponse,
  BrokerVoucherResponse,
  BrokerWithdrawalResponse,
  CommissionRule,
  EarningRow,
  KycChangeResponse,
  SellRight,
} from '../model/types';
import type { SellRightPreviewResponse } from '../../broker-admin/model/types';
import { normaliseCourse } from '../model/course';
import type {
  CourseQuizAnswers,
  CourseQuizSubmitResponse,
  CourseResponse,
} from '../model/course.types';
import { normaliseRules } from '../model/rules';
import { BROKER_ENDPOINTS as E } from './endpoints';

/** Its own client: broker token only, broker 401 handler only. The admin client is never used here. */
export const brokerClient = createApiClient(BROKER_TOKEN_STORAGE_KEY);

/** A 401 on a broker call clears only the broker token, then runs `onSignedOut`. Returns an unsubscribe. */
export function onBrokerUnauthorized(onSignedOut: () => void): () => void {
  brokerClient.setUnauthorizedHandler(() => {
    clearBrokerToken();
    onSignedOut();
  });
  return () => brokerClient.setUnauthorizedHandler(null);
}

const get = async <T>(url: string, params?: Record<string, string>) =>
  (await brokerClient.get<ApiResponse<T>>(url, params)).data;
const post = async <T>(url: string, body?: unknown) =>
  (await brokerClient.post<ApiResponse<T>>(url, body)).data;
const put = async <T>(url: string, body?: unknown) =>
  (await brokerClient.put<ApiResponse<T>>(url, body)).data;

export const brokerApi = {
  login: (body: BrokerLoginRequest) => post<BrokerLoginResponse>(E.LOGIN, body),
  acceptInvite: (body: BrokerAcceptInviteRequest) =>
    post<BrokerLoginResponse>(E.ACCEPT_INVITE, body),
  forgotPassword: (email: string) => post<unknown>(E.FORGOT_PASSWORD, { email }),
  resetPassword: (body: BrokerResetPasswordRequest) => post<unknown>(E.RESET_PASSWORD, body),
  logout: () => post<null>(E.LOGOUT),
  me: () => get<BrokerResponse>(E.ME),
  changePassword: (body: BrokerChangePasswordRequest) => post<unknown>(E.CHANGE_PASSWORD, body),

  submitKyc: (body: BrokerKycRequest) => put<BrokerResponse>(E.KYC, body),
  requestKycChange: (body: BrokerKycChangeRequest) => put<KycChangeResponse>(E.KYC_CHANGE, body),
  pendingKycChange: () => get<KycChangeResponse | null>(E.KYC_CHANGE),

  network: () => get<BrokerTreeNode[]>(E.NETWORK),
  invite: (body: BrokerInviteRequest) => post<BrokerResponse>(E.INVITES, body),
  invites: () => get<BrokerResponse[]>(E.INVITES),
  resendInvite: (id: string) => post<BrokerResponse>(E.INVITE_RESEND(id)),

  myRules: () => get<BrokerRulesResponse>(E.MY_RULES).then(normaliseRules),
  mySellRightPreview: () => get<SellRightPreviewResponse[]>(E.MY_SELL_RIGHT_PREVIEW),
  childRules: (id: string) => get<BrokerRulesResponse>(E.CHILD_RULES(id)).then(normaliseRules),
  setChildCommission: (id: string, body: CommissionRule) =>
    put<BrokerRulesResponse>(E.CHILD_COMMISSION(id), body).then(normaliseRules),
  setChildSellRights: (id: string, sellRights: SellRight[]) =>
    put<BrokerRulesResponse>(E.CHILD_SELL_RIGHTS(id), { sellRights }).then(normaliseRules),

  notices: () => get<BrokerNotice[]>(E.NOTICES),
  readNotice: (id: string) => post<null>(E.NOTICE_READ(id)),

  vouchers: () => get<BrokerVoucherResponse[]>(E.VOUCHERS),
  createVoucher: (body: BrokerVoucherCreateRequest) =>
    post<BrokerVoucherResponse>(E.VOUCHERS, body),
  previewVoucher: (body: BrokerVoucherPreviewRequest) =>
    post<BrokerVoucherPreviewResponse>(E.VOUCHER_PREVIEW, body),
  setVoucherActive: (id: string, active: boolean) =>
    put<BrokerVoucherResponse>(E.VOUCHER_ACTIVE(id), { active }),

  balance: () => get<BrokerBalance>(E.BALANCE),
  earnings: (page: number, size: number) =>
    get<EarningRow[]>(E.EARNINGS, { page: String(page), size: String(size) }),
  requestWithdrawal: () => post<BrokerWithdrawalResponse>(E.WITHDRAWALS),
  withdrawals: () => get<BrokerWithdrawalResponse[]>(E.WITHDRAWALS),

  course: () => get<CourseResponse>(E.COURSE).then(normaliseCourse),
  /** Safe to repeat: the server keeps the first time the lesson was watched. */
  markLessonWatched: (lessonId: string) => post<unknown>(E.COURSE_LESSON_WATCHED(lessonId)),
  submitCourseQuiz: (sectionId: string, answers: CourseQuizAnswers) =>
    post<CourseQuizSubmitResponse>(E.COURSE_QUIZ(sectionId), { answers }),
};
