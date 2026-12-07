import type { AuditMembershipRow } from '@inventory-platform/audit/types';

/** `(ROLE · designation, EMP-code)`; missing parts are left out, with no dangling separators. */
export function membershipDetail(membership: AuditMembershipRow): string {
  const hr = [membership.hrDesignation?.trim(), membership.hrEmployeeCode?.trim()].filter(
    (part): part is string => Boolean(part),
  );
  return `(${[membership.role, hr.join(', ')].filter(Boolean).join(' · ')})`;
}
