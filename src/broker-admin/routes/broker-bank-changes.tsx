import { redirect } from 'react-router';
import { ADMIN_PATHS } from '../../admin/session/adminGuard';

/** Old bookmarks of the bank-changes page land on the KYC changes page. */
export function clientLoader() {
  return redirect(ADMIN_PATHS.brokerKycChanges);
}
