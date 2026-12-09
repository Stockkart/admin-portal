// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  BROKER_TOKEN_STORAGE_KEY,
  clearBrokerToken,
  getBrokerToken,
  setBrokerToken,
} from './brokerToken';

describe('broker token store', () => {
  beforeEach(() => localStorage.clear());

  it('uses its own storage key', () => {
    expect(BROKER_TOKEN_STORAGE_KEY).toBe('stockkart.broker.token');
    setBrokerToken('b1');
    expect(localStorage.getItem('stockkart.broker.token')).toBe('b1');
    expect(getBrokerToken()).toBe('b1');
  });

  it('never reads or clears the admin or shop tokens', () => {
    localStorage.setItem('stockkart_admin_token', 'admin');
    localStorage.setItem('auth_token', 'shop');
    expect(getBrokerToken()).toBeNull();
    setBrokerToken('b1');
    clearBrokerToken();
    expect(getBrokerToken()).toBeNull();
    expect(localStorage.getItem('stockkart_admin_token')).toBe('admin');
    expect(localStorage.getItem('auth_token')).toBe('shop');
  });
});
