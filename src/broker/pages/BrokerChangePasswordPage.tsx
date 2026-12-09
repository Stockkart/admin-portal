import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Button,
  CenteredLoader,
  FormField,
  Input,
  journeyChrome,
} from '@inventory-platform/ui-kit';
import { useNotify } from '@inventory-platform/session';
import { brokerErrorMessage, checkNewPassword } from '../forms/brokerForms';
import { useBrokerChangePasswordMutation, useBrokerMeQuery } from '../queries/hooks';
import { BROKER_PATHS } from '../session/brokerGuard';
import { BrokerAuthCard } from '../ui/BrokerAuthCard';

export function BrokerChangePasswordPage() {
  const navigate = useNavigate();
  // The broker layout already guards the session; this page only needs the broker's email.
  const broker = useBrokerMeQuery(true).data;
  const change = useBrokerChangePasswordMutation();
  const [form, setForm] = useState({ current: '', password: '', again: '' });
  const [formError, setFormError] = useState<string | null>(null);

  if (!broker) return <CenteredLoader />;

  const submit = () => {
    const problem = form.current
      ? checkNewPassword(form.password, form.again)
      : 'Enter your current password.';
    setFormError(problem);
    if (problem) return;
    change.mutate(
      { currentPassword: form.current, newPassword: form.password },
      {
        onSuccess: () => {
          useNotify.success('Password updated.');
          navigate(BROKER_PATHS.home, { replace: true });
        },
      },
    );
  };

  const field = (key: keyof typeof form, label: string, autoComplete: string) => (
    <FormField label={label} htmlFor={`broker-change-${key}`} required>
      <Input
        id={`broker-change-${key}`}
        type="password"
        autoComplete={autoComplete}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        disabled={change.isPending}
      />
    </FormField>
  );

  return (
    <BrokerAuthCard
      title="Change password"
      subtitle={broker.email}
      error={formError ?? (change.error ? brokerErrorMessage(change.error) : null)}
    >
      {field('current', 'Current password', 'current-password')}
      {field('password', 'New password', 'new-password')}
      {field('again', 'Repeat new password', 'new-password')}
      <Button
        variant="solid"
        className={journeyChrome.authSubmit}
        loading={change.isPending}
        fullWidth
        onClick={submit}
      >
        Save password
      </Button>
      <Button variant="ghost" size="sm" onClick={() => navigate(BROKER_PATHS.home)}>
        Cancel
      </Button>
    </BrokerAuthCard>
  );
}
