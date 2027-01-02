export interface VideoSource {
  url: string;
  /** Picture height in pixels, e.g. 720 or 1080. */
  height: number;
}

/** A video counts as watched once this share of it has played. */
export const WATCHED_SHARE = 0.9;

/** True once playback has passed `share` of the video. False while the length is not known yet. */
export function hasWatchedEnough(
  currentTime: number,
  duration: number,
  share: number = WATCHED_SHARE,
): boolean {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) return false;
  return currentTime / duration >= share;
}

/**
 * The order to list `<source>` elements in: the browser plays the first one it can.
 * The best source at or under `maxHeight` comes first, then the smaller ones, and
 * anything larger goes last as a fallback. Sources without a URL are dropped.
 */
export function orderVideoSources<T extends VideoSource>(
  sources: readonly T[],
  maxHeight = 1080,
): T[] {
  const usable = sources.filter((s) => Boolean(s.url));
  const fits = usable.filter((s) => s.height <= maxHeight).sort((a, b) => b.height - a.height);
  const tooLarge = usable.filter((s) => s.height > maxHeight).sort((a, b) => a.height - b.height);
  return [...fits, ...tooLarge];
}

const MIME_BY_EXTENSION: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  ogv: 'video/ogg',
};

/** The `type` for a `<source>`, from the file ending; undefined when it is not a known one. */
export function videoMimeType(url: string): string | undefined {
  const ending = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(url)?.[1]?.toLowerCase();
  return ending ? MIME_BY_EXTENSION[ending] : undefined;
}
