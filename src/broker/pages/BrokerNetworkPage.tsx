import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  Inline,
  PageHeader,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { CopyLinkBox } from '../../broker-admin/ui/CopyLinkBox';
import { brokerStatusBadge } from '../../broker-admin/forms/brokerAdminForms';
import { InviteBrokerModal } from '../../broker-admin/ui/InviteBrokerModal';
import { brokerErrorMessage } from '../forms/brokerForms';
import {
  useBrokerInvitesQuery,
  useBrokerMeQuery,
  useBrokerNetworkQuery,
  useInviteChildMutation,
  useResendInviteMutation,
} from '../queries/hooks';
import { BrokerTree } from '../ui/BrokerTree';
import { ChildRulesDialog } from '../ui/ChildRulesDialog';

export function BrokerNetworkPage() {
  const me = useBrokerMeQuery(true).data;
  const network = useBrokerNetworkQuery();
  const invites = useBrokerInvitesQuery();
  const invite = useInviteChildMutation();
  const resend = useResendInviteMutation();
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const waiting = (invites.data ?? []).filter((b) => b.status === 'INVITED');

  if (network.isLoading || !me) return <CenteredLoader />;

  return (
    <Stack gap="md" width="full" maxWidth="lg" mx="auto">
      <PageHeader
        title="My network"
        description="Brokers you invited, and the brokers they invited."
        actions={
          <Button variant="solid" onClick={() => setInviting(true)}>
            Invite a broker
          </Button>
        }
      />
      {network.isError ? <Alert variant="danger">{brokerErrorMessage(network.error)}</Alert> : null}
      {resend.error ? <Alert variant="danger">{brokerErrorMessage(resend.error)}</Alert> : null}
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
      <Card>
        <CardBody>
          {network.data && network.data.length === 0 ? (
            <Text color="secondary">No brokers in your network yet.</Text>
          ) : null}
          {network.data ? (
            <BrokerTree
              nodes={network.data}
              actions={(node) =>
                node.parentBrokerId === me.id ? (
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Edit rules for ${node.name}`}
                    onClick={() => setEditing({ id: node.id, name: node.name })}
                  >
                    Edit rules
                  </Button>
                ) : null
              }
            />
          ) : null}
        </CardBody>
      </Card>
      {waiting.length > 0 ? (
        <Card>
          <CardBody>
            <Stack gap="sm">
              <Text weight="semibold">Invites not accepted yet</Text>
              {waiting.map((b) => {
                const badge = brokerStatusBadge(b.status);
                return (
                  <Inline key={b.id} justify="between" align="center" gap="sm" flexWrap>
                    <Stack gap="none">
                      <Text>{b.name}</Text>
                      <Text variant="caption" color="secondary">
                        {b.email}
                      </Text>
                    </Stack>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Resend invite to ${b.name}`}
                      disabled={resend.isPending}
                      onClick={() => resend.mutate(b.id)}
                    >
                      Resend invite
                    </Button>
                  </Inline>
                );
              })}
            </Stack>
          </CardBody>
        </Card>
      ) : null}
      {inviting ? (
        <InviteBrokerModal
          title="Invite a broker"
          invite={invite}
          onClose={() => {
            invite.reset();
            setInviting(false);
          }}
        />
      ) : null}
      {editing ? (
        <ChildRulesDialog
          childId={editing.id}
          childName={editing.name}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Stack>
  );
}
