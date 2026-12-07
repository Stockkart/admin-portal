import type { MouseEvent } from 'react';
import { Copy } from 'lucide-react';
import { useNotify } from '@inventory-platform/session';
import { IconButton, Inline, Text } from '@inventory-platform/ui-kit';

/** A phone as a `tel:` link plus a copy button. Neither click opens a clickable row. */
export function PhoneLink({ phone, role }: { phone: string; role: string }) {
  const copy = async (event: MouseEvent) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(phone);
      useNotify.success('Copied');
    } catch {
      useNotify.error('Could not copy the phone.');
    }
  };
  return (
    <Inline gap="xs">
      {/* ui-kit has no external-link primitive and a router Link cannot open tel:, so a plain anchor wraps Text. */}
      <a href={`tel:${phone}`} onClick={(event) => event.stopPropagation()}>
        <Text as="span" variant="caption">
          {phone}
        </Text>
      </a>
      <Text variant="caption" color="secondary">
        ({role})
      </Text>
      <IconButton label="Copy phone" size="sm" onClick={copy}>
        <Copy size={14} aria-hidden />
      </IconButton>
    </Inline>
  );
}
