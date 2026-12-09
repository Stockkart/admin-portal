import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Button, FormField, Input, journeyChrome } from '@inventory-platform/ui-kit';
import { brokerErrorMessage, checkNewPassword } from '../forms/brokerForms';
import { useBrokerAcceptInviteMutation } from '../queries/hooks';
import { brokerHomePath } from '../session/brokerGuard';
import { BrokerAuthCard } from '../ui/BrokerAuthCard';

export const INVALID_INVITE = 'This invite link is not valid or has expired. Ask for a new one.';

/** Public page behind the emailed invite link (`/broker/accept-invite?token=...`). */
export function BrokerAcceptInvitePage() {
  const navigate = useNavigate();
  const token = useSearchParams()[0].get('token') ?? '';
  const accept = useBrokerAcceptInviteMutation();
  const [form, setForm] = useState({ password: '', again: '' });
  const [formError, setFormError] = useState<string | null>(null);

  const submit = () => {
    const problem = token ? checkNewPassword(form.password, form.again) : INVALID_INVITE;
    setFormError(problem);
    if (problem) return;
    accept.mutate(
      { token, password: form.password },
      { onSuccess: (r) => navigate(brokerHomePath(r.broker.status), { replace: true }) },
    );
  };

  const field = (key: 'password' | 'again', label: string) => (
    <FormField label={label} htmlFor={`broker-invite-${key}`} required>
      <Input
        id={`broker-invite-${key}`}
        type="password"
        autoComplete="new-password"
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        disabled={accept.isPending}
      />
    </FormField>
  );

  return (
    <BrokerAuthCard
      title="Welcome to StockKart"
      subtitle="Choose a password to finish setting up your broker account."
      error={formError ?? (accept.error ? brokerErrorMessage(accept.error) : null)}
    >
      {field('password', 'Password')}
      {field('again', 'Repeat password')}
      <Button
        variant="solid"
        className={journeyChrome.authSubmit}
        loading={accept.isPending}
        fullWidth
        onClick={submit}
      >
        Set password and continue
      </Button>
    </BrokerAuthCard>
  );
}
