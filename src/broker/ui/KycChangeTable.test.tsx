// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@inventory-platform/ui-kit';
import { kycChange } from '../testing/fixtures';
import { KycChangeTable } from './KycChangeTable';

afterEach(cleanup);

const show = (change = kycChange()) =>
  render(
    <ThemeProvider>
      <KycChangeTable change={change} />
    </ThemeProvider>,
  );

describe('KycChangeTable', () => {
  it('lists only the requested fields with current and requested side by side', () => {
    show();
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(1 + 4);
    const bank = screen.getByRole('row', { name: /Bank/ });
    expect(within(bank).getByText('HDFC')).toBeInTheDocument();
    expect(within(bank).getByText('ICICI')).toBeInTheDocument();
    expect(screen.getByText('••••6621')).toBeInTheDocument();
    expect(screen.getByText('••••9999')).toBeInTheDocument();
    expect(screen.queryByText('12 MG Road')).toBeNull();
    expect(screen.queryByText('XXXX-XXXX-1234')).toBeNull();
  });

  it('includes address and Aadhaar when they are part of the request', () => {
    show(kycChange({ address: '9 Park St', aadhaarMasked: 'XXXX-XXXX-9876' }));
    expect(screen.getByText('9 Park St')).toBeInTheDocument();
    expect(screen.getByText('12 MG Road')).toBeInTheDocument();
    expect(screen.getByText('XXXX-XXXX-9876')).toBeInTheDocument();
  });
});
