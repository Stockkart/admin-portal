import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  Inline,
  PageHeader,
  ReasonDialog,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableEmptyRow,
  TableHead,
  TableHeaderCell,
  TableRow,
  Text,
} from '@inventory-platform/ui-kit';
import type { BrokerResponse } from '../model/types';
import { brokerStatusBadge, errorText, formatDateTime, orDash } from '../forms/brokerAdminForms';
import {
  useApproveBrokerMutation,
  useBrokerDetailQuery,
  useBrokerResetLink,
  useReinstateBrokerMutation,
  useRejectBrokerMutation,
  useResendBrokerInviteMutation,
  useRuleChangesQuery,
  useSetWithdrawalsBlockedMutation,
  useSuspendBrokerMutation,
} from '../queries/hooks';
import { CopyLinkBox } from '../ui/CopyLinkBox';
import { BrokerRulesPanel } from '../ui/BrokerRulesPanel';
import { BrokerLedgerPanel } from '../ui/BrokerLedgerPanel';
import { KycRevealDialog } from '../ui/KycRevealDialog';
import { MoveBrokerDialog } from '../ui/MoveBrokerDialog';

type Action = 'reject' | 'suspend' | 'reinstate' | 'block' | 'unblock';

const DIALOGS: Record<Action, { title: string; confirm: string }> = {
  reject: { title: 'Reject broker', confirm: 'Reject broker' },
  suspend: { title: 'Suspend broker', confirm: 'Suspend broker' },
  reinstate: { title: 'Reinstate broker', confirm: 'Reinstate broker' },
  block: { title: 'Block withdrawals', confirm: 'Block withdrawals' },
  unblock: { title: 'Allow withdrawals', confirm: 'Allow withdrawals' },
};

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <Stack gap="none">
      <Text variant="caption" color="secondary">
        {label}
      </Text>
      <Text>{orDash(value)}</Text>
    </Stack>
  );
}

function RuleHistory({ id }: { id: string }) {
  const changes = useRuleChangesQuery(id);
  return (
    <Card>
      <CardBody>
        <Stack gap="sm">
          <Text weight="semibold">Rule history</Text>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>When</TableHeaderCell>
                <TableHeaderCell>By</TableHeaderCell>
                <TableHeaderCell>Field</TableHeaderCell>
                <TableHeaderCell>From</TableHeaderCell>
                <TableHeaderCell>To</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(changes.data ?? []).length === 0 ? (
                <TableEmptyRow colSpan={5} message="No rule changes yet." />
              ) : (
                changes.data?.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{formatDateTime(c.at)}</TableCell>
                    <TableCell>{c.actorType}</TableCell>
                    <TableCell>{c.field}</TableCell>
                    <TableCell>{orDash(c.oldValueJson)}</TableCell>
                    <TableCell>{orDash(c.newValueJson)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Stack>
      </CardBody>
    </Card>
  );
}

export function AdminBrokerDetailPage() {
  const { id = '' } = useParams();
  const query = useBrokerDetailQuery(id);
  const approve = useApproveBrokerMutation();
  const resend = useResendBrokerInviteMutation();
  const resetLink = useBrokerResetLink();
  const reject = useRejectBrokerMutation();
  const suspend = useSuspendBrokerMutation();
  const reinstate = useReinstateBrokerMutation();
  const blocked = useSetWithdrawalsBlockedMutation();
  const [dialog, setDialog] = useState<Action | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [moving, setMoving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { reset: resetResend } = resend;
  const { reset: resetResetLink } = resetLink;
  // The page is reused for another :id; never show one broker's link on another.
  useEffect(() => {
    resetResend();
    resetResetLink();
  }, [id, resetResend, resetResetLink]);

  const broker: BrokerResponse | undefined = query.data;
  if (query.isLoading) return <CenteredLoader />;
  if (!broker) {
    return <Alert variant="danger">{errorText(query.error, 'Broker not found.')}</Alert>;
  }

  const badge = brokerStatusBadge(broker.status);
  const kyc = broker.kyc;
  const pending = reject.isPending || suspend.isPending || reinstate.isPending || blocked.isPending;
  const mutationError = [reject, suspend, reinstate, blocked].find((m) => m.error)?.error;

  const confirm = (reason: string) => {
    const done = { onSuccess: () => setDialog(null) };
    if (dialog === 'reject') reject.mutate({ id, reason }, done);
    else if (dialog === 'suspend') suspend.mutate({ id, reason }, done);
    else if (dialog === 'reinstate') reinstate.mutate({ id, reason }, done);
    else if (dialog) blocked.mutate({ id, blocked: dialog === 'block', reason }, done);
  };
  const close = () => {
    [reject, suspend, reinstate, blocked].forEach((m) => m.reset());
    setDialog(null);
  };
  const run = (mutation: { mutate: (v: string, o: { onError: (e: unknown) => void }) => void }) => {
    setActionError(null);
    mutation.mutate(id, { onError: (e) => setActionError(errorText(e)) });
  };

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      <PageHeader
        title={broker.name}
        description={broker.email}
        actions={
          <Inline gap="sm" flexWrap>
            {broker.status === 'PENDING' ? (
              <>
                <Button
                  variant="solid"
                  disabled={!kyc?.submittedAt}
                  loading={approve.isPending}
                  onClick={() => run(approve)}
                >
                  Approve
                </Button>
                <Button variant="outline" onClick={() => setDialog('reject')}>
                  Reject
                </Button>
              </>
            ) : null}
            {broker.status === 'INVITED' ? (
              <Button
                variant="outline"
                loading={resend.isPending}
                disabled={resend.isPending}
                onClick={() => run(resend)}
              >
                {resend.data?.inviteLink ? 'Resend again' : 'Resend invite'}
              </Button>
            ) : null}
            {broker.status === 'APPROVED' ? (
              <>
                <Button variant="outline" onClick={() => setDialog('suspend')}>
                  Suspend
                </Button>
                <Button variant="outline" onClick={() => setMoving(true)}>
                  Move broker
                </Button>
              </>
            ) : null}
            {broker.status === 'SUSPENDED' ? (
              <Button variant="outline" onClick={() => setDialog('reinstate')}>
                Reinstate
              </Button>
            ) : null}
            {broker.status !== 'INVITED' ? (
              <Button
                variant="outline"
                loading={resetLink.isPending}
                disabled={resetLink.isPending}
                onClick={() => {
                  setActionError(null);
                  resetLink.mutate(id, { onError: (e) => setActionError(errorText(e)) });
                }}
              >
                {resetLink.data ? 'Make a new reset link' : 'Copy reset link'}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              onClick={() => setDialog(broker.withdrawalsBlocked ? 'unblock' : 'block')}
            >
              {broker.withdrawalsBlocked ? 'Allow withdrawals' : 'Block withdrawals'}
            </Button>
          </Inline>
        }
      />
      {actionError ? <Alert variant="danger">{actionError}</Alert> : null}
      {resend.data?.inviteLink ? (
        <Alert variant="info">
          <Stack gap="xs">
            <Text>The invite email was not sent. Send this link to the broker yourself.</Text>
            <CopyLinkBox link={resend.data.inviteLink} />
            <Button size="sm" variant="ghost" onClick={() => resend.reset()}>
              Hide link
            </Button>
          </Stack>
        </Alert>
      ) : null}
      {resetLink.data ? (
        <Alert variant="warning">
          <Stack gap="xs">
            <Text>
              Anyone with this link can set this broker&apos;s password. It works for 1 hour and
              replaces any earlier link.
            </Text>
            <CopyLinkBox link={resetLink.data.link} />
            <Button size="sm" variant="ghost" onClick={() => resetLink.reset()}>
              Hide link
            </Button>
          </Stack>
        </Alert>
      ) : null}
      <Card>
        <CardBody>
          <Stack gap="md">
            <Inline gap="sm" align="center">
              <Badge variant={badge.variant}>{badge.label}</Badge>
              {broker.withdrawalsBlocked ? (
                <Badge variant="warning">Withdrawals blocked</Badge>
              ) : null}
            </Inline>
            {broker.statusReason ? <Text>{broker.statusReason}</Text> : null}
            <Inline gap="lg" flexWrap>
              <Field label="Phone" value={broker.phone} />
              <Field label="Parent broker" value={broker.parentBrokerId} />
              {broker.parentBrokerId ? (
                <Link to={`/brokers/${broker.parentBrokerId}`}>Open parent</Link>
              ) : null}
            </Inline>
          </Stack>
        </CardBody>
      </Card>
      <Card>
        <CardBody>
          <Stack gap="md">
            <Inline justify="between" align="center">
              <Text weight="semibold">KYC</Text>
              {kyc?.submittedAt ? (
                <Button size="sm" variant="outline" onClick={() => setRevealing(true)}>
                  Reveal full numbers
                </Button>
              ) : null}
            </Inline>
            {kyc?.submittedAt ? (
              <Inline gap="lg" flexWrap>
                <Field label="Submitted" value={formatDateTime(kyc.submittedAt)} />
                <Field label="Address" value={kyc.address} />
                <Field label="Qualification" value={kyc.qualification} />
                <Field label="Aadhaar" value={kyc.aadhaarMasked} />
                <Field label="Account holder" value={kyc.bankHolderName} />
                <Field label="Bank" value={kyc.bankName} />
                <Field label="Account" value={kyc.bankAccountMasked} />
                <Field label="IFSC" value={kyc.ifsc} />
              </Inline>
            ) : (
              <Text color="secondary">KYC not submitted yet.</Text>
            )}
          </Stack>
        </CardBody>
      </Card>
      {broker.status === 'APPROVED' || broker.status === 'SUSPENDED' ? (
        <BrokerRulesPanel brokerId={id} topLevel={broker.parentBrokerId === null} />
      ) : null}
      <BrokerLedgerPanel brokerId={id} />
      <RuleHistory id={id} />

      <ReasonDialog
        open={dialog !== null}
        title={dialog ? DIALOGS[dialog].title : ''}
        confirmLabel={dialog ? DIALOGS[dialog].confirm : ''}
        busy={pending}
        error={mutationError ? errorText(mutationError) : null}
        onConfirm={confirm}
        onClose={close}
      />
      {moving ? (
        <MoveBrokerDialog brokerId={id} brokerName={broker.name} onClose={() => setMoving(false)} />
      ) : null}
      {revealing ? <KycRevealDialog brokerId={id} onClose={() => setRevealing(false)} /> : null}
    </Stack>
  );
}
