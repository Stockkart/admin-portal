import type { MouseEvent } from 'react';
import { Copy } from 'lucide-react';
import { IconButton, Inline, Text } from '@inventory-platform/ui-kit';

/** A phone as a `tel:` link plus a copy button. Neither click opens a clickable row. */
export function PhoneLink({ phone, role }: { phone: string; role: string }) {
  const copy = (event: MouseEvent) => {
    event.stopPropagation();
    void navigator.clipboard?.writeText(phone);
  };
  return (
    <Inline gap="xs">
      <Text
        as="a"
        variant="caption"
        href={`tel:${phone}`}
        onClick={(event: MouseEvent) => event.stopPropagation()}
      >
        {phone}
      </Text>
      <Text variant="caption" color="secondary">
        ({role})
      </Text>
      <IconButton label="Copy phone" size="sm" onClick={copy}>
        <Copy size={14} aria-hidden />
      </IconButton>
    </Inline>
  );
}
