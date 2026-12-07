import { istDay } from '../filters';

/** Today's IST day as YYYY-MM-DD, read once at the page edge. */
export function todayIst(): string {
  return istDay(new Date());
}
