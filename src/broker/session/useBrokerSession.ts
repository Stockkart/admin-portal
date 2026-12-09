import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { onBrokerUnauthorized } from '../api/broker.api';
import { useBrokerMeQuery } from '../queries/hooks';
import { BROKER_PATHS, brokerRedirect, brokerSessionStatus } from './brokerGuard';
import { getBrokerToken } from './brokerToken';

/**
 * The signed-in broker for an area of the broker app, redirecting when the area is not allowed.
 * A 401 clears only the broker token; the admin session is untouched.
 */
export function useBrokerSession(area: 'login' | 'app') {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  // Read after mount: the token lives in localStorage, which the prerendered shell cannot see.
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  useEffect(() => setHasToken(getBrokerToken() !== null), []);

  useEffect(
    () =>
      onBrokerUnauthorized(() => {
        queryClient.clear();
        navigate(BROKER_PATHS.login, { replace: true });
      }),
    [navigate, queryClient],
  );

  const me = useBrokerMeQuery(hasToken === true);
  const status = brokerSessionStatus({
    hasToken: hasToken === true,
    hasBroker: me.data != null,
    error: me.error,
  });
  const redirect =
    hasToken === null
      ? null
      : brokerRedirect({ area, hasToken, status, brokerStatus: me.data?.status, pathname });
  useEffect(() => {
    if (redirect) navigate(redirect, { replace: true });
  }, [redirect, navigate]);

  return {
    broker: me.data ?? null,
    checking: hasToken === null || status === 'loading' || redirect !== null,
    unavailable: status === 'unavailable',
    retrying: me.isFetching,
    retry: () => void me.refetch(),
  };
}
