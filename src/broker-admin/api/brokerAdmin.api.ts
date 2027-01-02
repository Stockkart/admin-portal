import { apiClient } from '@inventory-platform/api-client';
import type { ApiResponse } from '@inventory-platform/contracts';
import { selectAdminTokenStorage } from '../../admin/session/adminToken';
import type {
  AdminInviteRequest,
  KycChangeResponse,
  BrokerResponse,
  BrokerRulesResponse,
  BrokerStatus,
  BrokerTreeNode,
  BrokerWithdrawalResponse,
  CommissionRule,
  KycReveal,
  LedgerRow,
  MovePreview,
  MoveRequest,
  PayWithdrawalRequest,
  PendingOrder,
  PoolPreviewResponse,
  PoolRule,
  RuleChange,
  SellRight,
  SellRightPreviewResponse,
} from '../model/types';
import type {
  AdminCourseResponse,
  AdminCourseSection,
  CourseProgressResponse,
  CourseSectionRequest,
  CourseUploadUrlRequest,
  CourseUploadUrlResponse,
} from '../model/course.types';
import { normaliseRules } from '../../broker/model/rules';
import { BROKER_ADMIN_ENDPOINTS as E } from './endpoints';

// These calls always carry the admin token, never the broker one (that lives in its own client).
selectAdminTokenStorage();

const get = async <T>(url: string, params?: Record<string, string>) =>
  (await apiClient.get<ApiResponse<T>>(url, params)).data;
const post = async <T>(url: string, body?: unknown) =>
  (await apiClient.post<ApiResponse<T>>(url, body)).data;
const put = async <T>(url: string, body?: unknown) =>
  (await apiClient.put<ApiResponse<T>>(url, body)).data;

const del = async <T>(url: string) => (await apiClient.delete<ApiResponse<T>>(url)).data;

const compact = (params: Record<string, string | undefined>) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v)) as Record<string, string>;

export const brokerAdminApi = {
  invite: (body: AdminInviteRequest) => post<BrokerResponse>(E.INVITE, body),
  resendInvite: (id: string) => post<BrokerResponse>(E.RESEND_INVITE(id)),
  resetLink: (id: string) => post<{ link: string; expiresAt: string }>(E.RESET_LINK(id)),
  list: (status?: BrokerStatus) => get<BrokerResponse[]>(E.BROKERS, compact({ status })),
  tree: () => get<BrokerTreeNode[]>(E.TREE),
  get: (id: string) => get<BrokerResponse>(E.BROKER(id)),
  approve: (id: string) => post<BrokerResponse>(E.ACTION(id, 'approve')),
  reject: (id: string, reason: string) => post<BrokerResponse>(E.ACTION(id, 'reject'), { reason }),
  withdrawInvite: (id: string, reason: string) =>
    post<BrokerResponse>(E.ACTION(id, 'withdraw-invite'), { reason }),
  suspend: (id: string, reason: string) =>
    post<BrokerResponse>(E.ACTION(id, 'suspend'), { reason }),
  reinstate: (id: string, reason: string) =>
    post<BrokerResponse>(E.ACTION(id, 'reinstate'), { reason }),
  setWithdrawalsBlocked: (id: string, blocked: boolean, reason: string) =>
    put<BrokerResponse>(E.WITHDRAWALS_BLOCKED(id), { blocked, reason }),
  previewMove: (id: string, body: MoveRequest) => post<MovePreview>(E.MOVE_PREVIEW(id), body),
  move: (id: string, body: MoveRequest) => post<BrokerResponse>(E.MOVE(id), body),
  revealKyc: (id: string) => post<KycReveal>(E.KYC_REVEAL(id)),

  rules: (id: string) => get<BrokerRulesResponse>(E.RULES(id)).then(normaliseRules),
  poolPreview: (planCode: string, rule: PoolRule) =>
    get<PoolPreviewResponse>(E.POOL_PREVIEW, {
      planCode,
      marginPct: String(rule.marginPct),
      paymentBonusPct: String(rule.paymentBonusPct),
      trainingBonusPct: String(rule.trainingBonusPct),
    }),
  sellRightPreview: (planCode: string, maxDiscountPercent: number) =>
    get<SellRightPreviewResponse>(E.SELL_RIGHT_PREVIEW, {
      planCode,
      maxDiscountPercent: String(maxDiscountPercent),
    }),
  setPoolRule: (id: string, body: PoolRule) =>
    put<BrokerRulesResponse>(E.POOL_RULE(id), body).then(normaliseRules),
  setCommissionRule: (id: string, body: CommissionRule) =>
    put<BrokerRulesResponse>(E.COMMISSION_RULE(id), body).then(normaliseRules),
  setSellRights: (id: string, sellRights: SellRight[]) =>
    put<BrokerRulesResponse>(E.SELL_RIGHTS(id), { sellRights }).then(normaliseRules),
  ruleChanges: (id: string) => get<RuleChange[]>(E.RULE_CHANGES(id)),

  kycChanges: (status = 'PENDING') => get<KycChangeResponse[]>(E.KYC_CHANGES, { status }),
  approveKycChange: (id: string) => post<KycChangeResponse>(E.KYC_CHANGE_APPROVE(id)),
  rejectKycChange: (id: string, reason: string) =>
    post<KycChangeResponse>(E.KYC_CHANGE_REJECT(id), { reason }),

  ledger: (filter: { brokerId?: string; orderId?: string }) =>
    get<{ rows: LedgerRow[] }>(E.LEDGER, compact(filter)),
  reviews: () => get<PendingOrder[]>(E.REVIEWS),
  approveReview: (orderId: string, reason?: string) =>
    post<unknown>(E.REVIEW_APPROVE(orderId), { reason }),
  forfeitReview: (orderId: string, reason: string) =>
    post<unknown>(E.REVIEW_FORFEIT(orderId), { reason }),
  training: (status = 'PENDING') => get<PendingOrder[]>(E.TRAINING, { status }),
  confirmTraining: (orderId: string, reason?: string) =>
    post<unknown>(E.TRAINING_CONFIRM(orderId), { reason }),
  forfeitTraining: (orderId: string, reason: string) =>
    post<unknown>(E.TRAINING_FORFEIT(orderId), { reason }),

  course: () => get<AdminCourseResponse>(E.COURSE),
  createCourseSection: (body: CourseSectionRequest) =>
    post<AdminCourseSection>(E.COURSE_SECTIONS, body),
  /** A full replace: send every lesson and question, with its id when it has one. */
  updateCourseSection: (id: string, body: CourseSectionRequest) =>
    put<AdminCourseSection>(E.COURSE_SECTION(id), body),
  deleteCourseSection: (id: string) => del<unknown>(E.COURSE_SECTION(id)),
  /** `sectionIds` must be every existing section id, in the new order. */
  reorderCourseSections: (sectionIds: string[]) => put<unknown>(E.COURSE_ORDER, { sectionIds }),
  courseUploadUrl: (body: CourseUploadUrlRequest) =>
    post<CourseUploadUrlResponse>(E.COURSE_UPLOAD_URL, body),
  courseProgress: () => get<CourseProgressResponse>(E.COURSE_PROGRESS),

  withdrawals: (status?: string) =>
    get<BrokerWithdrawalResponse[]>(E.WITHDRAWALS, compact({ status })),
  payWithdrawal: (id: string, body: PayWithdrawalRequest) =>
    post<BrokerWithdrawalResponse>(E.WITHDRAWAL_PAY(id), body),
  rejectWithdrawal: (id: string, reason: string) =>
    post<BrokerWithdrawalResponse>(E.WITHDRAWAL_REJECT(id), { reason }),
};
