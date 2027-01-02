import { cn } from '../utils/cn';
import styles from './feedback.module.css';

export interface SkeletonProps {
  /** Any CSS length. Default `100%`. */
  width?: string;
  /** Any CSS length. Default `1rem`. */
  height?: string;
  className?: string;
}

/** A grey shimmering block that stands in for content that is still loading. */
export function Skeleton({ width = '100%', height = '1rem', className }: SkeletonProps) {
  return <div className={cn(styles.skeleton, className)} style={{ width, height }} aria-hidden />;
}
