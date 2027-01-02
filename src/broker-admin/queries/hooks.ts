import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { brokerAdminApi as api } from '../api/brokerAdmin.api';
import type {
  AdminInviteRequest,
  BrokerStatus,
  CommissionRule,
  MoveRequest,
  PayWithdrawalRequest,
  PoolRule,
  SellRight,
} from '../model/types';
import type { CourseSectionRequest, CourseUploadUrlRequest } from '../model/course.types';
import { brokerAdminKeys as keys } from './keys';

/** Any write can change statuses, counts and queues, so every broker-admin query is refetched. */
function useWrite<V, R>(fn: (v: V) => Promise<R>, gcTime?: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    gcTime,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  });
}

export const useBrokersQuery = (status: BrokerStatus | '') =>
  useQuery({ queryKey: keys.list(status), queryFn: () => api.list(status || undefined) });
export const useBrokerTreeQuery = () => useQuery({ queryKey: keys.tree(), queryFn: api.tree });
export const useBrokerDetailQuery = (id: string) =>
  useQuery({ queryKey: keys.detail(id), queryFn: () => api.get(id) });
export const useBrokerRulesAdminQuery = (id: string) =>
  useQuery({ queryKey: keys.rules(id), queryFn: () => api.rules(id) });
/** The worked example under the pool rule form; asks only with a plan and a rule that parsed. */
export const usePoolPreviewQuery = (planCode: string, rule: PoolRule | null) =>
  useQuery({
    queryKey: keys.poolPreview(planCode, rule ?? {}),
    queryFn: () => api.poolPreview(planCode, rule as PoolRule),
    enabled: Boolean(planCode && rule),
    retry: false,
  });
/** One sell right's rupee working; asks only once the percent parsed. */
export const useSellRightPreviewQuery = (planCode: string, percent: number | null) =>
  useQuery({
    queryKey: keys.sellRightPreview(planCode, percent ?? -1),
    queryFn: () => api.sellRightPreview(planCode, percent as number),
    enabled: percent !== null,
    retry: false,
  });
export const useBrokerLedgerQuery = (brokerId: string, orderId?: string) =>
  useQuery({
    queryKey: keys.ledger(brokerId, orderId ?? ''),
    queryFn: () => api.ledger({ brokerId, orderId }),
  });
export const useRuleChangesQuery = (id: string) =>
  useQuery({ queryKey: keys.ruleChanges(id), queryFn: () => api.ruleChanges(id) });

export const useInviteBrokerMutation = () =>
  useWrite((body: AdminInviteRequest) => api.invite(body), 0); // result may hold a link
export const useResendBrokerInviteMutation = () =>
  useWrite((id: string) => api.resendInvite(id), 0);
/** The link only lives in the mutation result shown on screen; reset() drops it. */
export const useBrokerResetLink = () =>
  useMutation({ mutationFn: (id: string) => api.resetLink(id), gcTime: 0 });
export const useApproveBrokerMutation = () => useWrite((id: string) => api.approve(id));
export const useRejectBrokerMutation = () =>
  useWrite((v: { id: string; reason: string }) => api.reject(v.id, v.reason));
export const useWithdrawBrokerInviteMutation = () =>
  useWrite((v: { id: string; reason: string }) => api.withdrawInvite(v.id, v.reason));
export const useSuspendBrokerMutation = () =>
  useWrite((v: { id: string; reason: string }) => api.suspend(v.id, v.reason));
export const useReinstateBrokerMutation = () =>
  useWrite((v: { id: string; reason: string }) => api.reinstate(v.id, v.reason));
export const useSetWithdrawalsBlockedMutation = () =>
  useWrite((v: { id: string; blocked: boolean; reason: string }) =>
    api.setWithdrawalsBlocked(v.id, v.blocked, v.reason),
  );

/** The plain Aadhaar and account number are never kept: no cache entry survives the dialog. */
export function useRevealKycMutation() {
  return useMutation({ mutationFn: (id: string) => api.revealKyc(id), gcTime: 0 });
}

export const usePreviewMoveMutation = () =>
  useMutation({
    mutationFn: (v: { id: string; body: MoveRequest }) => api.previewMove(v.id, v.body),
  });
export const useMoveBrokerMutation = () =>
  useWrite((v: { id: string; body: MoveRequest }) => api.move(v.id, v.body));

export const useSetPoolRuleMutation = () =>
  useWrite((v: { id: string; body: PoolRule }) => api.setPoolRule(v.id, v.body));
export const useSetCommissionRuleMutation = () =>
  useWrite((v: { id: string; body: CommissionRule }) => api.setCommissionRule(v.id, v.body));
export const useSetSellRightsMutation = () =>
  useWrite((v: { id: string; rights: SellRight[] }) => api.setSellRights(v.id, v.rights));

export const useKycChangesQuery = () =>
  useQuery({ queryKey: keys.kycChanges(), queryFn: () => api.kycChanges() });
export const useApproveKycChangeMutation = () => useWrite((id: string) => api.approveKycChange(id));
export const useRejectKycChangeMutation = () =>
  useWrite((v: { id: string; reason: string }) => api.rejectKycChange(v.id, v.reason));

export const useBrokerReviewsQuery = () =>
  useQuery({ queryKey: keys.reviews(), queryFn: api.reviews });
export const useApproveReviewMutation = () =>
  useWrite((v: { orderId: string; reason?: string }) => api.approveReview(v.orderId, v.reason));
export const useForfeitReviewMutation = () =>
  useWrite((v: { orderId: string; reason: string }) => api.forfeitReview(v.orderId, v.reason));
export const useBrokerTrainingQuery = () =>
  useQuery({ queryKey: keys.training(), queryFn: () => api.training() });
export const useConfirmTrainingMutation = () =>
  useWrite((v: { orderId: string; reason?: string }) => api.confirmTraining(v.orderId, v.reason));
export const useForfeitTrainingMutation = () =>
  useWrite((v: { orderId: string; reason: string }) => api.forfeitTraining(v.orderId, v.reason));

export const useBrokerWithdrawalsAdminQuery = (status: string) =>
  useQuery({
    queryKey: keys.withdrawals(status),
    queryFn: () => api.withdrawals(status || undefined),
  });
export const usePayWithdrawalMutation = () =>
  useWrite((v: { id: string; body: PayWithdrawalRequest }) => api.payWithdrawal(v.id, v.body));
export const useRejectWithdrawalMutation = () =>
  useWrite((v: { id: string; reason: string }) => api.rejectWithdrawal(v.id, v.reason));

export const useBrokerCourseAdminQuery = () =>
  useQuery({ queryKey: keys.course(), queryFn: api.course });
export const useCourseProgressQuery = () =>
  useQuery({ queryKey: keys.courseProgress(), queryFn: api.courseProgress });
export const useCreateCourseSectionMutation = () =>
  useWrite((body: CourseSectionRequest) => api.createCourseSection(body));
export const useUpdateCourseSectionMutation = () =>
  useWrite((v: { id: string; body: CourseSectionRequest }) =>
    api.updateCourseSection(v.id, v.body),
  );
export const useDeleteCourseSectionMutation = () =>
  useWrite((id: string) => api.deleteCourseSection(id));
export const useReorderCourseSectionsMutation = () =>
  useWrite((sectionIds: string[]) => api.reorderCourseSections(sectionIds));
/** Asks where to send a file. Nothing is stored by this call, so no query is refetched. */
export const useCourseUploadUrlMutation = () =>
  useMutation({ mutationFn: (body: CourseUploadUrlRequest) => api.courseUploadUrl(body) });
