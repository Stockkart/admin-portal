import type { MouseEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  Inline,
  PageHeader,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import type { AuditMembershipRow } from '@inventory-platform/audit/types';
import { isApiError } from '@inventory-platform/api-client';
import { ADMIN_PATHS } from '../../admin/session/adminGuard';
import { adminErrorMessage, formatAdminDate } from '../../plan-admin/admin/format';
import { useAuditUserDetailQuery } from '../queries/hooks';
import { isPlainLeftClick } from '../ui/isPlainLeftClick';
import { membershipDetail } from '../ui/membershipText';
import { PhoneLink } from '../ui/PhoneLink';

function Dash() {
  return (
    <Text variant="caption" color="secondary">
      —
    </Text>
  );
}

export function UserDetailPage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const query = useAuditUserDetailQuery(userId ?? null);
  const data = query.data;

  const fromSearch = (location.state as { fromSearch?: string } | null)?.fromSearch ?? '';
  const backTo = `${ADMIN_PATHS.users}${fromSearch}`;

  const openShop = (event: MouseEvent, shopId: string) => {
    if (!isPlainLeftClick(event)) return;
    event.preventDefault();
    navigate(`${ADMIN_PATHS.shops}/${encodeURIComponent(shopId)}`);
  };

  const shopLink = (shopId: string, name: string | null) => (
    <Text
      as="a"
      weight="semibold"
      href={`${ADMIN_PATHS.shops}/${encodeURIComponent(shopId)}`}
      onClick={(event: MouseEvent) => openShop(event, shopId)}
    >
      {name ?? shopId}
    </Text>
  );

  const backLink = (
    <Link to={backTo}>
      <Text as="span" variant="caption">
        ← Back to users
      </Text>
    </Link>
  );

  if (query.isError && isApiError(query.error) && query.error.status === 404) {
    return (
      <Stack gap="md" width="full" maxWidth="xl" mx="auto">
        {backLink}
        <Alert variant="warning">User not found</Alert>
      </Stack>
    );
  }

  if (query.isError) {
    return (
      <Stack gap="md" width="full" maxWidth="xl" mx="auto">
        {backLink}
        <Alert variant="danger">{adminErrorMessage(query.error, 'Could not load the user.')}</Alert>
      </Stack>
    );
  }

  if (!data) {
    return (
      <Stack gap="md" width="full" maxWidth="xl" mx="auto">
        {backLink}
        <Text color="secondary">Loading user…</Text>
      </Stack>
    );
  }

  const { user, pendingInvitations, pendingJoinRequests } = data;

  const membershipLine = (membership: AuditMembershipRow) => (
    <Inline
      key={`${membership.shopId}-${membership.joinedAt ?? ''}-${membership.endedAt ?? ''}`}
      gap="sm"
      flexWrap
    >
      {shopLink(membership.shopId, membership.shopName)}
      <Text variant="caption" color={membership.active ? 'primary' : 'secondary'}>
        {membershipDetail(membership)}
      </Text>
      <Text variant="caption" color="secondary">
        {`joined ${formatAdminDate(membership.joinedAt)}`}
      </Text>
      {!membership.active ? (
        <Text variant="caption" color="secondary">
          {`left ${formatAdminDate(membership.endedAt)}`}
        </Text>
      ) : null}
      {membership.customPermissions ? <Badge variant="info">Custom permissions</Badge> : null}
    </Inline>
  );

  return (
    <Stack gap="md" width="full" maxWidth="xl" mx="auto">
      {backLink}
      <PageHeader
        title={user.name ?? user.userId}
        description={user.active ? 'Active account' : 'Inactive account'}
      />

      <Card>
        <CardBody>
          <Stack gap="xs">
            <Text weight="semibold">Contact</Text>
            {user.phone ? <PhoneLink phone={user.phone} role="user" /> : <Dash />}
            <Text variant="caption">{user.email ?? '—'}</Text>
            <Inline gap="sm">
              {user.legacyOnly ? <Badge variant="neutral">legacy</Badge> : null}
              <Text variant="caption" color="secondary">
                {`Joined ${formatAdminDate(
                  user.createdAt,
                )} · Last sign-in (recent only) ${formatAdminDate(user.lastTokenIssuedAt)}`}
              </Text>
            </Inline>
          </Stack>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <Stack gap="xs">
            <Text weight="semibold">Shops</Text>
            {user.shops.length === 0 ? <Dash /> : user.shops.map(membershipLine)}
          </Stack>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <Stack gap="xs">
            <Text weight="semibold">Pending invitations</Text>
            {pendingInvitations.length === 0 ? (
              <Dash />
            ) : (
              pendingInvitations.map((invite) => (
                <Inline key={invite.invitationId} gap="sm" flexWrap>
                  {shopLink(invite.shopId, invite.shopName)}
                  <Text variant="caption">{`(${invite.role})`}</Text>
                  <Text variant="caption" color="secondary">
                    {`invited by ${invite.inviterName ?? '—'} on ${formatAdminDate(
                      invite.createdAt,
                    )}`}
                  </Text>
                  <Text variant="caption" color="secondary">
                    {`expires ${formatAdminDate(invite.expiresAt)}`}
                  </Text>
                </Inline>
              ))
            )}
          </Stack>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <Stack gap="xs">
            <Text weight="semibold">Pending join requests</Text>
            {pendingJoinRequests.length === 0 ? (
              <Dash />
            ) : (
              pendingJoinRequests.map((request) => (
                <Inline key={request.requestId} gap="sm" flexWrap>
                  {shopLink(request.shopId, request.shopName)}
                  {request.requestedRole ? (
                    <Text variant="caption">{`(${request.requestedRole})`}</Text>
                  ) : null}
                  <Text variant="caption" color="secondary">
                    {`requested ${formatAdminDate(request.createdAt)}`}
                  </Text>
                  {request.message ? <Text variant="caption">{request.message}</Text> : null}
                </Inline>
              ))
            )}
          </Stack>
        </CardBody>
      </Card>
    </Stack>
  );
}
