import { useEffect, useRef, useState } from 'react';
import { Button, Inline, Input, Stack, Text } from '@inventory-platform/ui-kit';

/** A link the person sends themselves (for example on WhatsApp). Never logged or stored. */
export function CopyLinkBox({ link }: { link: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setState('copied');
      timer.current = setTimeout(() => setState('idle'), 2000);
    } catch {
      // Insecure context or permission denied: select the text so Ctrl+C works.
      input.current?.select();
      setState('manual');
    }
  };

  return (
    <Stack gap="xs">
      <Inline gap="sm" align="center">
        <Input
          ref={input}
          aria-label="Link"
          readOnly
          value={link}
          onFocus={(e) => e.currentTarget.select()}
        />
        <Button variant="outline" onClick={copy}>
          {state === 'copied' ? 'Copied' : 'Copy'}
        </Button>
      </Inline>
      {state === 'manual' ? <Text variant="caption">Press Ctrl+C</Text> : null}
    </Stack>
  );
}
