import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Button, FormField, Input, journeyChrome } from '@inventory-platform/ui-kit';
import { useNotify } from '@inventory-platform/session';
import { brokerErrorMessage, checkNewPassword } from '../forms/brokerForms';
import { useBrokerResetPasswordMutation } from '../queries/hooks';
import { BROKER_PATHS } from '../session/brokerGuard';
import { BrokerAuthCard } from '../ui/BrokerAuthCard';

/** Public page behind the emailed reset link (`/broker/reset-password?token=...`). */
export function BrokerResetPasswordPage() {
  const navigate = useNavigate();
  const token = useSearchParams()[0].get('token') ?? '';
  const reset = useBrokerResetPasswordMutation();
  const [form, setForm] = useState({ password: '', again: '' });
  const [formError, setFormError] = useState<string | null>(null);

  const submit = () => {
    const problem = token
      ? checkNewPassword(form.password, form.again)
      : 'This reset link is incomplete. Ask for a new one.';
    setFormError(problem);
    if (problem) return;
    reset.mutate(
      { token, newPassword: form.password },
      {
        onSuccess: () => {
          useNotify.success('Password set. Sign in with your new password.');
          navigate(BROKER_PATHS.login, { replace: true });
        },
      },
    );
  };

  const field = (key: 'password' | 'again', label: string) => (
    <FormField label={label} htmlFor={`broker-reset-${key}`} required>
      <Input
        id={`broker-reset-${key}`}
        type="password"
        autoComplete="new-password"
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        disabled={reset.isPending}
      />
    </FormField>
  );

  return (
    <BrokerAuthCard
      title="Set a new password"
      error={formError ?? (reset.error ? brokerErrorMessage(reset.error) : null)}
      footer={<Link to={BROKER_PATHS.login}>Back to sign in</Link>}
    >
      {field('password', 'New password')}
      {field('again', 'Repeat new password')}
      <Button
        variant="solid"
        className={journeyChrome.authSubmit}
        loading={reset.isPending}
        fullWidth
        onClick={submit}
      >
        Save password
      </Button>
    </BrokerAuthCard>
  );
}
