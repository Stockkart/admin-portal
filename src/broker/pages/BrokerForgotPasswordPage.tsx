import { useState } from 'react';
import { Link } from 'react-router';
import { Button, FormField, journeyChrome } from '@inventory-platform/ui-kit';
import { EmailInput } from '../../admin/ui/EmailInput';
import { brokerErrorMessage, toEmail } from '../forms/brokerForms';
import { useBrokerForgotPasswordMutation } from '../queries/hooks';
import { BROKER_PATHS } from '../session/brokerGuard';
import { BrokerAuthCard } from '../ui/BrokerAuthCard';

export function BrokerForgotPasswordPage() {
  const forgot = useBrokerForgotPasswordMutation();
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const submit = () => {
    const request = toEmail(email);
    if (typeof request === 'string') return setFormError(request);
    setFormError(null);
    forgot.mutate(request.email);
  };

  return (
    <BrokerAuthCard
      title="Reset your password"
      subtitle="We email a link to set a new one."
      error={formError ?? (forgot.error ? brokerErrorMessage(forgot.error) : null)}
      info={
        forgot.isSuccess ? 'If that email belongs to a broker, a reset link is on its way.' : null
      }
      footer={<Link to={BROKER_PATHS.login}>Back to sign in</Link>}
    >
      <FormField label="Email" htmlFor="broker-forgot-email">
        <EmailInput
          id="broker-forgot-email"
          value={email}
          onChange={setEmail}
          disabled={forgot.isPending}
        />
      </FormField>
      <Button
        variant="solid"
        className={journeyChrome.authSubmit}
        loading={forgot.isPending}
        fullWidth
        onClick={submit}
      >
        Send reset link
      </Button>
    </BrokerAuthCard>
  );
}
