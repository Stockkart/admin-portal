import { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  FormField,
  Input,
  PageHeader,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { useNotify } from '@inventory-platform/session';
import {
  brokerErrorMessage,
  toBankRequest,
  toKycRequest,
  type BankForm,
  type KycForm,
} from '../forms/brokerForms';
import {
  useBrokerMeQuery,
  usePendingBankChangeQuery,
  useRequestBankChangeMutation,
  useSubmitKycMutation,
} from '../queries/hooks';
import { isLimitedBroker } from '../session/brokerGuard';
import { BankFields } from '../ui/BankFields';
import { KycSummary } from '../ui/KycSummary';

const EMPTY_BANK: BankForm = { holder: '', bank: '', account: '', ifsc: '' };
const EMPTY_KYC: KycForm = { address: '', qualification: '', aadhaar: '', ...EMPTY_BANK };

function KycFormCard() {
  const submitKyc = useSubmitKycMutation();
  const [form, setForm] = useState<KycForm>(EMPTY_KYC);
  const [formError, setFormError] = useState<string | null>(null);
  const error = formError ?? (submitKyc.error ? brokerErrorMessage(submitKyc.error) : null);

  const submit = () => {
    const request = toKycRequest(form);
    setFormError(typeof request === 'string' ? request : null);
    if (typeof request === 'string') return;
    submitKyc.mutate(request, {
      onSuccess: () => {
        // The plain numbers must not outlive the submit: the page shows the masked ones.
        setForm(EMPTY_KYC);
        useNotify.success('KYC submitted.');
      },
    });
  };

  return (
    <Card>
      <CardBody>
        <Stack gap="md">
          <Text weight="semibold">Submit your KYC</Text>
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <FormField label="Address" htmlFor="kyc-address" required>
            <Input
              id="kyc-address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </FormField>
          <FormField label="Qualification" htmlFor="kyc-qualification" required>
            <Input
              id="kyc-qualification"
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
            />
          </FormField>
          <FormField label="Aadhaar number" htmlFor="kyc-aadhaar" required>
            <Input
              id="kyc-aadhaar"
              inputMode="numeric"
              autoComplete="off"
              value={form.aadhaar}
              onChange={(e) => setForm({ ...form, aadhaar: e.target.value })}
            />
          </FormField>
          <BankFields form={form} onChange={setForm} disabled={submitKyc.isPending} />
          <Button variant="solid" loading={submitKyc.isPending} onClick={submit}>
            Submit KYC
          </Button>
        </Stack>
      </CardBody>
    </Card>
  );
}

function BankChangeCard() {
  const pending = usePendingBankChangeQuery().data;
  const request = useRequestBankChangeMutation();
  const [form, setForm] = useState<BankForm>(EMPTY_BANK);
  const [formError, setFormError] = useState<string | null>(null);
  const error = formError ?? (request.error ? brokerErrorMessage(request.error) : null);

  const submit = () => {
    const body = toBankRequest(form);
    setFormError(typeof body === 'string' ? body : null);
    if (typeof body === 'string') return;
    request.mutate(body, {
      onSuccess: () => {
        setForm(EMPTY_BANK);
        useNotify.success('Bank change requested.');
      },
    });
  };

  return (
    <Card>
      <CardBody>
        <Stack gap="md">
          <Text weight="semibold">Change bank account</Text>
          {pending ? (
            <Alert variant="info">
              <Stack gap="xs">
                <Text>
                  {pending.holderName}, {pending.bankName}, {pending.accountMasked}, {pending.ifsc}
                </Text>
                <Text>
                  This change is waiting for approval. Withdrawals use your current account until
                  then.
                </Text>
              </Stack>
            </Alert>
          ) : null}
          {error ? <Alert variant="danger">{error}</Alert> : null}
          <BankFields form={form} onChange={setForm} disabled={request.isPending} />
          <Button variant="solid" loading={request.isPending} onClick={submit}>
            Request bank change
          </Button>
        </Stack>
      </CardBody>
    </Card>
  );
}

export function BrokerProfilePage() {
  const me = useBrokerMeQuery(true).data;
  if (!me) return <CenteredLoader />;
  return (
    <Stack gap="md" width="full" maxWidth="md" mx="auto">
      <PageHeader title="Profile and KYC" description={`${me.name} · ${me.email}`} />
      {me.kyc?.submittedAt ? (
        <Card>
          <CardBody>
            <Stack gap="md">
              <Text weight="semibold">Submitted KYC</Text>
              <KycSummary kyc={me.kyc} />
            </Stack>
          </CardBody>
        </Card>
      ) : null}
      {isLimitedBroker(me.status) ? <KycFormCard /> : <BankChangeCard />}
    </Stack>
  );
}
