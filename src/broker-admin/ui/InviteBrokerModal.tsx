import { useState } from 'react';
import { Alert, Button, FormField, Input, Modal, Stack, Text } from '@inventory-platform/ui-kit';
import { EmailInput } from '../../admin/ui/EmailInput';
import { errorText } from '../forms/brokerAdminForms';
import type { AdminInviteRequest, BrokerResponse } from '../model/types';
import { CopyLinkBox } from './CopyLinkBox';

/** Any invite call: the admin one (top-level) or a broker inviting a child. */
export interface InviteMutation {
  mutate: (
    body: AdminInviteRequest,
    options: { onSuccess: (broker: BrokerResponse) => void },
  ) => void;
  isPending: boolean;
  error: unknown;
}

/** Mount only while open so every opening starts with an empty form. */
export function InviteBrokerModal({
  onClose,
  invite,
  title = 'Invite top-level broker',
}: {
  onClose: () => void;
  invite: InviteMutation;
  title?: string;
}) {
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const error = formError ?? (invite.error ? errorText(invite.error) : null);

  const submit = () => {
    const request = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim().toLowerCase(),
    };
    if (!request.name || !request.phone || !request.email) {
      return setFormError('Enter the name, phone and email.');
    }
    setFormError(null);
    invite.mutate(request, {
      onSuccess: (broker) => (broker.inviteLink ? setLink(broker.inviteLink) : onClose()),
    });
  };

  const field = (key: keyof typeof form, label: string) => (
    <FormField label={label} htmlFor={`invite-broker-${key}`} required>
      {key === 'email' ? (
        <EmailInput
          id="invite-broker-email"
          value={form.email}
          onChange={(email) => setForm({ ...form, email })}
          disabled={invite.isPending}
        />
      ) : (
        <Input
          id={`invite-broker-${key}`}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          disabled={invite.isPending}
        />
      )}
    </FormField>
  );

  if (link) {
    return (
      <Modal open onClose={onClose} size="md">
        <Modal.Header title={title} onClose={onClose} />
        <Modal.Body>
          <Stack gap="md">
            <Text>The invite email was not sent. Send this link to the broker yourself.</Text>
            <CopyLinkBox link={link} />
          </Stack>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="solid" onClick={onClose}>
            Done
          </Button>
        </Modal.Footer>
      </Modal>
    );
  }

  return (
    <Modal open onClose={invite.isPending ? undefined : onClose} size="md">
      <Modal.Header title={title} onClose={invite.isPending ? undefined : onClose} />
      <Modal.Body>
        <Stack gap="md">
          {error ? <Alert variant="danger">{error}</Alert> : null}
          {field('name', 'Name')}
          {field('phone', 'Phone')}
          {field('email', 'Email')}
        </Stack>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline" onClick={onClose} disabled={invite.isPending}>
          Cancel
        </Button>
        <Button variant="solid" loading={invite.isPending} onClick={submit}>
          Send invite
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
