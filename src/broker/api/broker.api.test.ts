// @vitest-environment jsdom
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let seen: InternalAxiosRequestConfig[] = [];
let failWith401 = false;

beforeEach(() => {
  seen = [];
  failWith401 = false;
  localStorage.clear();
  vi.resetModules();
  axios.defaults.adapter = async (config) => {
    seen.push(config);
    const response = {
      status: failWith401 ? 401 : 200,
      statusText: '',
      headers: {},
      config,
      data: failWith401
        ? { message: 'Session expired' }
        : { success: true, data: { id: 'b1', email: 'b@x.in' } },
    };
    if (failWith401) throw new AxiosError('x', '401', config, null, response);
    return response;
  };
});
afterEach(() => vi.restoreAllMocks());

describe('brokerApi', () => {
  it('sends the broker token and not the admin token', async () => {
    localStorage.setItem('stockkart_admin_token', 'admin-token');
    localStorage.setItem('stockkart.broker.token', 'broker-token');
    const { brokerApi } = await import('./broker.api');
    await brokerApi.me();
    expect(seen[0].url).toBe('/broker/auth/me');
    expect(seen[0].headers.Authorization).toBe('Bearer broker-token');
  });

  it('sends no Authorization header without a broker token, even when an admin is signed in', async () => {
    localStorage.setItem('stockkart_admin_token', 'admin-token');
    const { brokerApi } = await import('./broker.api');
    await brokerApi.me();
    expect(seen[0].headers.Authorization).toBeUndefined();
  });

  it('a 401 clears only the broker token', async () => {
    localStorage.setItem('stockkart_admin_token', 'admin-token');
    localStorage.setItem('stockkart.broker.token', 'broker-token');
    const { brokerApi, onBrokerUnauthorized } = await import('./broker.api');
    const out = vi.fn();
    onBrokerUnauthorized(out);
    failWith401 = true;
    await expect(brokerApi.me()).rejects.toThrow('Session expired');
    expect(localStorage.getItem('stockkart.broker.token')).toBeNull();
    expect(localStorage.getItem('stockkart_admin_token')).toBe('admin-token');
    expect(out).toHaveBeenCalledOnce();
  });

  it('wrong credentials on login do not count as an expired session', async () => {
    localStorage.setItem('stockkart.broker.token', 'broker-token');
    const { brokerApi, onBrokerUnauthorized } = await import('./broker.api');
    const out = vi.fn();
    onBrokerUnauthorized(out);
    failWith401 = true;
    await expect(brokerApi.login({ email: 'a@b.in', password: 'x' })).rejects.toThrow();
    expect(out).not.toHaveBeenCalled();
  });
});
