// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { maskedKyc, me } from '../testing/fixtures';
import { renderBroker } from '../testing/renderBroker';
import { BrokerProfilePage } from './BrokerProfilePage';

const api = vi.hoisted(() => ({
  me: vi.fn(),
  submitKyc: vi.fn(),
  requestBankChange: vi.fn(),
  pendingBankChange: vi.fn(),
}));
vi.mock('../api/broker.api', () => ({
  brokerApi: api,
  onBrokerUnauthorized: () => () => undefined,
}));
beforeEach(() => {
  localStorage.setItem('stockkart.broker.token', 't');
  api.pendingBankChange.mockResolvedValue(null);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  Object.values(api).forEach((f) => f.mockReset());
});

const fill = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

function fillKyc(over: Record<string, string> = {}) {
  const v = {
    address: '12 MG Road',
    qualification: 'B.Com',
    aadhaar: '123412341234',
    holder: 'Asha K',
    bank: 'HDFC',
    account: '5566778899',
    ifsc: 'HDFC0000123',
    ...over,
  };
  fill(/^Address/, v.address);
  fill(/^Qualification/, v.qualification);
  fill(/^Aadhaar number/, v.aadhaar);
  fill(/^Account holder/, v.holder);
  fill(/^Bank name/, v.bank);
  fill(/^Account number/, v.account);
  fill(/^IFSC/, v.ifsc);
  fireEvent.click(screen.getByRole('button', { name: 'Submit KYC' }));
}

describe('BrokerProfilePage KYC', () => {
  it.each([
    [{ aadhaar: '1234' }, 'Aadhaar number must be 12 digits.'],
    [{ ifsc: 'BAD' }, 'IFSC must be 11 characters: 4 letters, a zero, then 6 letters or digits.'],
    [{ account: '123' }, 'Account number must be 9 to 18 digits.'],
  ])('blocks %j before calling the API', async (over, message) => {
    api.me.mockResolvedValue(me({ status: 'PENDING' }));
    renderBroker(<BrokerProfilePage />);
    await screen.findByLabelText(/^Address/);
    fillKyc(over);
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(api.submitKyc).not.toHaveBeenCalled();
  });

  it('submits clean values and then shows only masked numbers', async () => {
    api.me.mockResolvedValue(me({ status: 'PENDING' }));
    api.submitKyc.mockResolvedValue(me({ status: 'PENDING', kyc: maskedKyc }));
    renderBroker(<BrokerProfilePage />);
    await screen.findByLabelText(/^Address/);
    fillKyc({ ifsc: 'hdfc0000123' });
    await waitFor(() =>
      expect(api.submitKyc).toHaveBeenCalledWith({
        address: '12 MG Road',
        qualification: 'B.Com',
        aadhaarNumber: '123412341234',
        bankHolderName: 'Asha K',
        bankName: 'HDFC',
        bankAccountNumber: '5566778899',
        ifsc: 'HDFC0000123',
      }),
    );
    expect(await screen.findByText('XXXX-XXXX-1234')).toBeInTheDocument();
    expect(screen.getByText('••••6621')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('123412341234');
    expect(screen.queryByDisplayValue('123412341234')).toBeNull();
    expect(screen.queryByDisplayValue('5566778899')).toBeNull();
  });

  it('shows the API error', async () => {
    api.me.mockResolvedValue(me({ status: 'PENDING' }));
    api.submitKyc.mockRejectedValue(new Error('Aadhaar already used by another broker'));
    renderBroker(<BrokerProfilePage />);
    await screen.findByLabelText(/^Address/);
    fillKyc();
    expect(await screen.findByText('Aadhaar already used by another broker')).toBeInTheDocument();
  });
});

describe('BrokerProfilePage bank change', () => {
  it('approved brokers change the bank account through a request, not the KYC form', async () => {
    api.me.mockResolvedValue(me({ kyc: maskedKyc }));
    api.requestBankChange.mockResolvedValue({});
    renderBroker(<BrokerProfilePage />);
    expect(await screen.findByText('••••6621')).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Aadhaar number/)).toBeNull();
    fill(/^Account holder/, 'Asha K');
    fill(/^Bank name/, 'ICICI');
    fill(/^Account number/, '998877665544');
    fill(/^IFSC/, 'ICIC0000001');
    fireEvent.click(screen.getByRole('button', { name: 'Request bank change' }));
    await waitFor(() =>
      expect(api.requestBankChange).toHaveBeenCalledWith({
        bankHolderName: 'Asha K',
        bankName: 'ICICI',
        bankAccountNumber: '998877665544',
        ifsc: 'ICIC0000001',
      }),
    );
  });

  it('shows a pending change, masked, and the old account stays in use', async () => {
    api.me.mockResolvedValue(me({ kyc: maskedKyc }));
    api.pendingBankChange.mockResolvedValue({
      id: 'c1',
      holderName: 'Asha K',
      bankName: 'ICICI',
      accountMasked: '••••9999',
      ifsc: 'ICIC0000001',
      status: 'PENDING',
    });
    renderBroker(<BrokerProfilePage />);
    expect(await screen.findByText(/••••9999/)).toBeInTheDocument();
    expect(screen.getByText(/waiting for approval/i)).toBeInTheDocument();
  });
});
