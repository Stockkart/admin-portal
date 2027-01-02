import { cn } from '../utils/cn';
import styles from './ProgressBar.module.css';

export interface ProgressBarProps {
  /** How far along, from 0 to `max`. Values outside that range are clamped. */
  value: number;
  /** Default 100. */
  max?: number;
  /** Spoken name, e.g. "Course progress". */
  label: string;
  className?: string;
}

/** The share of `max` that `value` is, as a whole percent from 0 to 100. */
export function progressPercent(value: number, max = 100): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
  return Math.round((Math.min(Math.max(value, 0), max) / max) * 100);
}

/** A thin horizontal bar showing how much of something is done. */
export function ProgressBar({ value, max = 100, label, className }: ProgressBarProps) {
  const percent = progressPercent(value, max);
  return (
    <div
      className={cn(styles.track, className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div className={styles.fill} style={{ width: `${percent}%` }} />
    </div>
  );
}
