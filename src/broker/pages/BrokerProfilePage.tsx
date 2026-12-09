import { useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CenteredLoader,
  FormField,
  Inline,
  Input,
  PageHeader,
  Stack,
  Text,
} from '@inventory-platform/ui-kit';
import { useNotify } from '@inventory-platform/session';
import {
  brokerErrorMessage,
  kycFormFrom,
  toKycChangeRequest,
  toKycRequest,
  type KycForm,
} from '../forms/brokerForms';
import {
  useBrokerMeQuery,
  usePendingKycChangeQuery,
  useRequestKycChangeMutation,
  useSubmitKycMutation,
} from '../queries/hooks';
import { isLimitedBroker } from '../session/brokerGuard';
import { BankFields } from '../ui/BankFields';
import { KycChangeTable } from '../ui/KycChangeTable';
import { KycSummary } from '../ui/KycSummary';
import type { BrokerKyc, KycChangeResponse } from '../model/types';

const EMPTY_KYC: KycForm = {
  address: '',
  qualification: '',
  aadhaar: '',
  holder: '',
  bank: '',
  account: '',
  ifsc: '',
};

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

function PendingChange({ change }: { change: KycChangeResponse }) {
  return (
    <Alert variant="info">
      <Stack gap="sm">
        <Text weight="semibold">Waiting for approval ({change.status})</Text>
        <KycChangeTable change={change} />
        <Text>
          Your details stay as they are until it is approved. Sending a new request replaces this
          one.
        </Text>
      </Stack>
    </Alert>
  );
}

function KycChangeForm({ kyc, onDone }: { kyc: BrokerKyc; onDone: () => void }) {
  const request = useRequestKycChangeMutation();
  const [form, setForm] = useState<KycForm>(() => kycFormFrom(kyc));
  const [formError, setFormError] = useState<string | null>(null);
  const error = formError ?? (request.error ? brokerErrorMessage(request.error) : null);

  const submit = () => {
    const body = toKycChangeRequest(form, kyc);
    setFormError(typeof body === 'string' ? body : null);
    if (typeof body === 'string') return;
    request.mutate(body, {
      onSuccess: () => {
        useNotify.success('Change requested.');
        onDone();
      },
    });
  };

  return (
    <Stack gap="md">
      {error ? <Alert variant="danger">{error}</Alert> : null}
      <FormField label="Address" htmlFor="kyc-address">
        <Input
          id="kyc-address"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
        />
      </FormField>
      <FormField label="Qualification" htmlFor="kyc-qualification">
        <Input
          id="kyc-qualification"
          value={form.qualification}
          onChange={(e) => setForm({ ...form, qualification: e.target.value })}
        />
      </FormField>
      <FormField label="Aadhaar number" htmlFor="kyc-aadhaar">
        <Input
          id="kyc-aadhaar"
          inputMode="numeric"
          autoComplete="off"
          placeholder="leave empty to keep"
          value={form.aadhaar}
          onChange={(e) => setForm({ ...form, aadhaar: e.target.value })}
        />
      </FormField>
      <BankFields form={form} onChange={setForm} disabled={request.isPending} keepBlank />
      <Inline gap="sm">
        <Button variant="solid" loading={request.isPending} onClick={submit}>
          Send change request
        </Button>
        <Button variant="outline" disabled={request.isPending} onClick={onDone}>
          Cancel
        </Button>
      </Inline>
    </Stack>
  );
}

/** Submitted KYC is read-only. Changes go through a request that an admin approves. */
function KycChangeCard({ kyc }: { kyc: BrokerKyc }) {
  const pending = usePendingKycChangeQuery(true).data;
  const [editing, setEditing] = useState(false);
  return (
    <Card>
      <CardBody>
        <Stack gap="md">
          <Text weight="semibold">Change your details</Text>
          {pending ? <PendingChange change={pending} /> : null}
          {editing ? (
            <KycChangeForm kyc={kyc} onDone={() => setEditing(false)} />
          ) : (
            <Inline>
              <Button variant="solid" onClick={() => setEditing(true)}>
                Request change
              </Button>
            </Inline>
          )}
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
      {me.kyc?.submittedAt ? (
        isLimitedBroker(me.status) ? null : (
          <KycChangeCard kyc={me.kyc} />
        )
      ) : isLimitedBroker(me.status) ? (
        <KycFormCard />
      ) : null}
    </Stack>
  );
}
