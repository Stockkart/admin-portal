import { useCallback, useEffect, useRef, type SyntheticEvent } from 'react';
import { cn } from '../utils/cn';
import {
  WATCHED_SHARE,
  hasWatchedEnough,
  orderVideoSources,
  videoMimeType,
  type VideoSource,
} from './videoRules';
import styles from './VideoPlayer.module.css';

/**
 * Calls `onWatched` once, the first time playback passes `share` of the video or the video ends.
 * It resets only when the component using it mounts again, so give the player a `key` per video.
 */
export function useWatchedOnce(onWatched: (() => void) | undefined, share = WATCHED_SHARE) {
  const fired = useRef(false);
  const callback = useRef(onWatched);
  useEffect(() => {
    callback.current = onWatched;
  }, [onWatched]);

  const fire = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    callback.current?.();
  }, []);

  const onTimeUpdate = useCallback(
    (event: SyntheticEvent<HTMLVideoElement>) => {
      const { currentTime, duration } = event.currentTarget;
      if (hasWatchedEnough(currentTime, duration, share)) fire();
    },
    [fire, share],
  );

  return { onTimeUpdate, onEnded: fire };
}

export interface VideoPlayerProps {
  sources: readonly VideoSource[];
  /** Picture shown before the video starts. */
  poster?: string | null;
  /** Spoken name of the player. */
  title: string;
  /** Called once per mount when the viewer has watched enough (see `watchedShare`). */
  onWatched?: () => void;
  /** Share of the video that counts as watched. Default 0.9. */
  watchedShare?: number;
  /** Sources taller than this are offered last. Default 1080. */
  maxHeight?: number;
  className?: string;
}

/** The browser's own video player with its controls, 16:9, never wider than its container. */
export function VideoPlayer({
  sources,
  poster,
  title,
  onWatched,
  watchedShare = WATCHED_SHARE,
  maxHeight = 1080,
  className,
}: VideoPlayerProps) {
  const watched = useWatchedOnce(onWatched, watchedShare);

  return (
    <video
      className={cn(styles.video, className)}
      controls
      playsInline
      preload="metadata"
      poster={poster || undefined}
      aria-label={title}
      onTimeUpdate={watched.onTimeUpdate}
      onEnded={watched.onEnded}
    >
      {orderVideoSources(sources, maxHeight).map((source) => (
        <source key={source.url} src={source.url} type={videoMimeType(source.url)} />
      ))}
      Your browser cannot play this video.
    </video>
  );
}
