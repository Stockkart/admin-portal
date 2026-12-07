import type { MouseEvent } from 'react';

/** Only a plain left-click is taken over; ctrl/cmd/shift/middle-click keep the browser's link behaviour. */
export function isPlainLeftClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
