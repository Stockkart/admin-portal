// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kycChange, maskedKyc, me } from '../testing/fixtures';
import { renderBroker } from '../testing/renderBroker';
import { BrokerProfilePage } from './BrokerProfilePage';

const api = vi.hoisted(() => ({
  me: vi.fn(),
  submitKyc: vi.fn(),
  requestKycChange: vi.fn(),
  pendingKycChange: vi.fn(),
}));
vi.mock('../api/broker.api', () => ({
  brokerApi: api,
  onBrokerUnauthorized: () => () => undefined,
}));
beforeEach(() => {
  localStorage.setItem('stockkart.broker.token', 't');
  api.pendingKycChange.mockResolvedValue(null);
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

const openChangeForm = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Request change' }));
  await screen.findByLabelText(/^Address/);
};
const send = () => fireEvent.click(screen.getByRole('button', { name: 'Send change request' }));

describe('BrokerProfilePage KYC change', () => {
  it('lets an approved broker without KYC submit it later', async () => {
    api.me.mockResolvedValue(me());
    renderBroker(<BrokerProfilePage />);
    expect(await screen.findByRole('button', { name: 'Submit KYC' })).toBeInTheDocument();
  });

  it('shows submitted KYC read-only, with no KYC form', async () => {
    api.me.mockResolvedValue(me({ kyc: maskedKyc }));
    renderBroker(<BrokerProfilePage />);
    expect(await screen.findByText('••••6621')).toBeInTheDocument();
    expect(screen.getByText('XXXX-XXXX-1234')).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Address/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Submit KYC' })).toBeNull();
  });

  it('pre-fills non-secret values and leaves Aadhaar and account empty', async () => {
    api.me.mockResolvedValue(me({ kyc: maskedKyc }));
    renderBroker(<BrokerProfilePage />);
    await openChangeForm();
    expect(screen.getByLabelText(/^Address/)).toHaveValue('12 MG Road');
    expect(screen.getByLabelText(/^Bank name/)).toHaveValue('HDFC');
    expect(screen.getByLabelText(/^Aadhaar number/)).toHaveValue('');
    expect(screen.getByLabelText(/^Aadhaar number/)).toHaveAttribute(
      'placeholder',
      'leave empty to keep',
    );
    expect(screen.getByLabelText(/^Account number/)).toHaveValue('');
    expect(screen.getByLabelText(/^Account number/)).toHaveAttribute(
      'placeholder',
      'leave empty to keep',
    );
  });

  it('sends only the changed fields', async () => {
    api.me.mockResolvedValue(me({ kyc: maskedKyc }));
    api.requestKycChange.mockResolvedValue(kycChange({ address: '9 Park St' }));
    renderBroker(<BrokerProfilePage />);
    await openChangeForm();
    fill(/^Address/, '9 Park St');
    send();
    await waitFor(() =>
      expect(api.requestKycChange).toHaveBeenCalledWith({ address: '9 Park St' }),
    );
  });

  it('sends all four bank fields together', async () => {
    api.me.mockResolvedValue(me({ kyc: maskedKyc }));
    api.requestKycChange.mockResolvedValue(kycChange());
    renderBroker(<BrokerProfilePage />);
    await openChangeForm();
    fill(/^Bank name/, 'ICICI');
    fill(/^Account number/, '998877665544');
    fill(/^IFSC/, 'ICIC0000001');
    send();
    await waitFor(() =>
      expect(api.requestKycChange).toHaveBeenCalledWith({
        bankHolderName: 'Asha K',
        bankName: 'ICICI',
        bankAccountNumber: '998877665544',
        ifsc: 'ICIC0000001',
      }),
    );
  });

  it('blocks a partial bank change and an empty change before calling the API', async () => {
    api.me.mockResolvedValue(me({ kyc: maskedKyc }));
    renderBroker(<BrokerProfilePage />);
    await openChangeForm();
    send();
    expect(screen.getByText('Change at least one detail.')).toBeInTheDocument();
    fill(/^Bank name/, 'ICICI');
    send();
    expect(screen.getByText('Account number must be 9 to 18 digits.')).toBeInTheDocument();
    expect(api.requestKycChange).not.toHaveBeenCalled();
  });

  it('shows the server message verbatim', async () => {
    api.me.mockResolvedValue(me({ kyc: maskedKyc }));
    api.requestKycChange.mockRejectedValue(new Error('Your change is under review.'));
    renderBroker(<BrokerProfilePage />);
    await openChangeForm();
    fill(/^Address/, '9 Park St');
    send();
    expect(await screen.findByText('Your change is under review.')).toBeInTheDocument();
  });

  it('shows the pending request, requested against current, and says a new one replaces it', async () => {
    api.me.mockResolvedValue(me({ kyc: maskedKyc }));
    api.pendingKycChange.mockResolvedValue(kycChange());
    renderBroker(<BrokerProfilePage />);
    expect(await screen.findByText('••••9999')).toBeInTheDocument();
    expect(screen.getByText('ICICI')).toBeInTheDocument();
    expect(screen.getByText(/Waiting for approval/i)).toBeInTheDocument();
    expect(screen.getByText(/replaces/i)).toBeInTheDocument();
  });

  it('gives a brokers still awaiting approval read-only details and no change button', async () => {
    api.me.mockResolvedValue(me({ status: 'PENDING', kyc: maskedKyc }));
    renderBroker(<BrokerProfilePage />);
    expect(await screen.findByText('••••6621')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Request change' })).toBeNull();
    expect(screen.queryByLabelText(/^Address/)).toBeNull();
    expect(api.pendingKycChange).not.toHaveBeenCalled();
  });
});
