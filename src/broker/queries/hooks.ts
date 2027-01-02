import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { brokerApi } from '../api/broker.api';
import { clearBrokerToken, setBrokerToken } from '../session/brokerToken';
import type {
  BrokerChangePasswordRequest,
  BrokerInviteRequest,
  BrokerKycChangeRequest,
  BrokerKycRequest,
  BrokerResetPasswordRequest,
  BrokerVoucherCreateRequest,
  BrokerVoucherPreviewRequest,
  BrokerLoginResponse,
  CommissionRule,
  SellRight,
} from '../model/types';
import { withLessonWatched, withQuizResult } from '../model/course';
import type { CourseQuizAnswers, CourseResponse } from '../model/course.types';
import { brokerKeys } from './keys';

export function useBrokerMeQuery(enabled: boolean) {
  return useQuery({
    queryKey: brokerKeys.me(),
    queryFn: brokerApi.me,
    enabled,
    retry: false,
    staleTime: 60_000,
  });
}

/** Stores the token and the broker; used by both sign-in and accept-invite. */
function useSignedIn<T>(call: (body: T) => Promise<BrokerLoginResponse>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: call,
    onSuccess: (response) => {
      setBrokerToken(response.token);
      queryClient.setQueryData(brokerKeys.me(), response.broker);
    },
  });
}

export const useBrokerLoginMutation = () => useSignedIn(brokerApi.login);
export const useBrokerAcceptInviteMutation = () => useSignedIn(brokerApi.acceptInvite);

export function useBrokerLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => brokerApi.logout().catch(() => undefined),
    onSettled: () => {
      clearBrokerToken();
      queryClient.clear();
    },
  });
}

export const useBrokerForgotPasswordMutation = () =>
  useMutation({ mutationFn: (email: string) => brokerApi.forgotPassword(email) });
export const useBrokerResetPasswordMutation = () =>
  useMutation({ mutationFn: (body: BrokerResetPasswordRequest) => brokerApi.resetPassword(body) });
export const useBrokerChangePasswordMutation = () =>
  useMutation({
    mutationFn: (body: BrokerChangePasswordRequest) => brokerApi.changePassword(body),
  });

export function useSubmitKycMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: BrokerKycRequest) => brokerApi.submitKyc(body),
    onSuccess: (broker) => queryClient.setQueryData(brokerKeys.me(), broker),
  });
}

export function usePendingKycChangeQuery(enabled: boolean) {
  return useQuery({
    queryKey: brokerKeys.pendingKycChange(),
    queryFn: brokerApi.pendingKycChange,
    enabled,
  });
}

export function useRequestKycChangeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: BrokerKycChangeRequest) => brokerApi.requestKycChange(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: brokerKeys.pendingKycChange() }),
  });
}

export const useBrokerNetworkQuery = () =>
  useQuery({ queryKey: brokerKeys.network(), queryFn: brokerApi.network });
export const useBrokerInvitesQuery = () =>
  useQuery({ queryKey: brokerKeys.invites(), queryFn: brokerApi.invites });

export function useInviteChildMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: BrokerInviteRequest) => brokerApi.invite(body),
    gcTime: 0, // the result may hold an invite link
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: brokerKeys.invites() });
      void queryClient.invalidateQueries({ queryKey: brokerKeys.network() });
    },
  });
}

export function useResendInviteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => brokerApi.resendInvite(id),
    gcTime: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: brokerKeys.invites() }),
  });
}

export const useBrokerRulesQuery = (childId: string | null) =>
  useQuery({
    queryKey: brokerKeys.rules(childId ?? 'me'),
    queryFn: () => (childId ? brokerApi.childRules(childId) : brokerApi.myRules()),
  });

export const useMySellRightPreviewQuery = () =>
  useQuery({ queryKey: brokerKeys.sellRightPreview(), queryFn: brokerApi.mySellRightPreview });

export function useSetChildCommissionMutation(childId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CommissionRule) => brokerApi.setChildCommission(childId, body),
    onSuccess: (rules) => queryClient.setQueryData(brokerKeys.rules(childId), rules),
  });
}

export function useSetChildSellRightsMutation(childId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rights: SellRight[]) => brokerApi.setChildSellRights(childId, rights),
    onSuccess: (rules) => queryClient.setQueryData(brokerKeys.rules(childId), rules),
  });
}

export const useBrokerNoticesQuery = () =>
  useQuery({ queryKey: brokerKeys.notices(), queryFn: brokerApi.notices });

export function useReadNoticeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => brokerApi.readNotice(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: brokerKeys.notices() }),
  });
}

export const useBrokerVouchersQuery = () =>
  useQuery({ queryKey: brokerKeys.vouchers(), queryFn: brokerApi.vouchers });

export function useCreateBrokerVoucherMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: BrokerVoucherCreateRequest) => brokerApi.createVoucher(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: brokerKeys.vouchers() }),
  });
}

/** The server prices the discount; `request` is null until the form is complete. */
export const useBrokerVoucherPreviewQuery = (request: BrokerVoucherPreviewRequest | null) =>
  useQuery({
    queryKey: brokerKeys.voucherPreview(request),
    queryFn: () => brokerApi.previewVoucher(request as BrokerVoucherPreviewRequest),
    enabled: request !== null,
    retry: false,
  });

export function useSetBrokerVoucherActiveMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      brokerApi.setVoucherActive(id, active),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: brokerKeys.vouchers() }),
  });
}

export const useBrokerBalanceQuery = () =>
  useQuery({ queryKey: brokerKeys.balance(), queryFn: brokerApi.balance });

export const useBrokerEarningsQuery = (page: number, size: number) =>
  useQuery({
    queryKey: brokerKeys.earnings(page, size),
    queryFn: () => brokerApi.earnings(page, size),
  });

export const useBrokerWithdrawalsQuery = () =>
  useQuery({ queryKey: brokerKeys.withdrawals(), queryFn: brokerApi.withdrawals });

export function useRequestWithdrawalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => brokerApi.requestWithdrawal(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: brokerKeys.withdrawals() });
      void queryClient.invalidateQueries({ queryKey: brokerKeys.balance() });
    },
  });
}

export const useBrokerCourseQuery = () =>
  useQuery({ queryKey: brokerKeys.course(), queryFn: brokerApi.course });

/** Ticks the lesson in the cached course once the server has stored it; the page is not reloaded, so the video keeps playing. */
export function useMarkLessonWatchedMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (lessonId: string) => brokerApi.markLessonWatched(lessonId),
    onSuccess: (_, lessonId) =>
      queryClient.setQueryData<CourseResponse>(brokerKeys.course(), (course) =>
        course ? withLessonWatched(course, lessonId) : course,
      ),
  });
}

/** Returns the marked attempt and keeps its score on the section in the cached course. */
export function useSubmitCourseQuizMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sectionId, answers }: { sectionId: string; answers: CourseQuizAnswers }) =>
      brokerApi.submitCourseQuiz(sectionId, answers),
    onSuccess: (result, { sectionId }) =>
      queryClient.setQueryData<CourseResponse>(brokerKeys.course(), (course) =>
        course ? withQuizResult(course, sectionId, result) : course,
      ),
  });
}
