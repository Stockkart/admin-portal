import { Inline, Stack, Text } from '@inventory-platform/ui-kit';
import type { BrokerKyc } from '../model/types';

function Item({ label, value }: { label: string; value: string | null }) {
  return (
    <Stack gap="none">
      <Text variant="caption" color="secondary">
        {label}
      </Text>
      <Text>{value || '—'}</Text>
    </Stack>
  );
}

/** What was submitted, exactly as the API returns it: Aadhaar and account number are masked. */
export function KycSummary({ kyc }: { kyc: BrokerKyc }) {
  return (
    <Inline gap="lg" flexWrap>
      <Item label="Address" value={kyc.address} />
      <Item label="Qualification" value={kyc.qualification} />
      <Item label="Aadhaar" value={kyc.aadhaarMasked} />
      <Item label="Account holder" value={kyc.bankHolderName} />
      <Item label="Bank" value={kyc.bankName} />
      <Item label="Account" value={kyc.bankAccountMasked} />
      <Item label="IFSC" value={kyc.ifsc} />
    </Inline>
  );
}
