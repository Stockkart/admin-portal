import type { BrokerRulesResponse } from './types';

/** The API sends null for lists on a broker with no rules record yet; the app always sees arrays. */
export const normaliseRules = (raw: BrokerRulesResponse): BrokerRulesResponse => ({
  ...raw,
  sellRights: raw.sellRights ?? [],
  effectiveSellRights: raw.effectiveSellRights ?? [],
});
