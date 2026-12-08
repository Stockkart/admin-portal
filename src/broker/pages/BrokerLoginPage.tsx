import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Button,
  CenteredLoader,
  FormField,
  Input,
  journeyChrome,
} from '@inventory-platform/ui-kit';
import { EmailInput } from '../../admin/ui/EmailInput';
import { brokerErrorMessage, toLogin } from '../forms/brokerForms';
import { useBrokerLoginMutation } from '../queries/hooks';
import { BROKER_PATHS, brokerHomePath } from '../session/brokerGuard';
import { useBrokerSession } from '../session/useBrokerSession';
import { BrokerAuthCard } from '../ui/BrokerAuthCard';

export function BrokerLoginPage() {
  const navigate = useNavigate();
  const { checking } = useBrokerSession('login');
  const login = useBrokerLoginMutation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [formError, setFormError] = useState<string | null>(null);

  const submit = () => {
    const request = toLogin(form);
    if (typeof request === 'string') return setFormError(request);
    setFormError(null);
    login.mutate(request, {
      onSuccess: (r) => navigate(brokerHomePath(r.broker.status), { replace: true }),
    });
  };

  if (checking) return <CenteredLoader />;

  return (
    <BrokerAuthCard
      title="StockKart Broker"
      subtitle="Sign in with your broker account."
      error={formError ?? (login.error ? brokerErrorMessage(login.error) : null)}
      footer={<Link to={BROKER_PATHS.forgotPassword}>Forgot your password?</Link>}
    >
      <FormField label="Email" htmlFor="broker-email">
        <EmailInput
          id="broker-email"
          autoComplete="username"
          value={form.email}
          onChange={(email) => setForm({ ...form, email })}
          disabled={login.isPending}
        />
      </FormField>
      <FormField label="Password" htmlFor="broker-password">
        <Input
          id="broker-password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          disabled={login.isPending}
        />
      </FormField>
      <Button
        variant="solid"
        className={journeyChrome.authSubmit}
        loading={login.isPending}
        fullWidth
        onClick={submit}
      >
        Sign in
      </Button>
    </BrokerAuthCard>
  );
}
