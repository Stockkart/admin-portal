import { useEffect, useRef, useState } from 'react';

export const SEARCH_DEBOUNCE_MS = 300;

/**
 * A search box backed by the URL. The input keeps its own draft (so spaces survive and typing
 * never fights the URL); the draft is pushed out once after typing pauses. When the URL value
 * changes from outside (back/forward, a tile click) the draft follows it.
 */
export function useDebouncedSearch(
  urlValue: string,
  commit: (value: string) => void,
  delayMs = SEARCH_DEBOUNCE_MS,
) {
  const [draft, setDraft] = useState(urlValue);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCommitted = useRef(urlValue);
  const commitRef = useRef(commit);
  commitRef.current = commit;

  useEffect(() => {
    // The URL is now what we last pushed (or what we already show): keep the draft.
    if (urlValue === lastCommitted.current) return;
    lastCommitted.current = urlValue;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setDraft(urlValue);
  }, [urlValue]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const onChange = (value: string) => {
    setDraft(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      lastCommitted.current = value.trim();
      commitRef.current(value);
    }, delayMs);
  };

  return { value: draft, onChange };
}
