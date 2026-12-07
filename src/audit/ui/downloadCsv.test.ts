import { describe, expect, it } from 'vitest';
import { csvFileName } from './downloadCsv';

describe('csvFileName', () => {
  it('names a dated list after its range', () => {
    expect(
      csvFileName('transactions', { from: '2026-11-09', to: '2026-12-08' }, '2026-12-08'),
    ).toBe('stockkart-transactions-2026-11-09_2026-12-08.csv');
    expect(csvFileName('wallet', { from: '2026-12-01', to: '2026-12-08' }, '2026-12-08')).toBe(
      'stockkart-wallet-2026-12-01_2026-12-08.csv',
    );
  });

  it('names Shops, Users and a whole-history shop view after the IST day', () => {
    expect(csvFileName('shops', {}, '2026-12-08')).toBe('stockkart-shops-20261208.csv');
    expect(csvFileName('users', {}, '2026-12-08')).toBe('stockkart-users-20261208.csv');
    expect(csvFileName('wallet', { from: null, to: null }, '2026-12-08')).toBe(
      'stockkart-wallet-20261208.csv',
    );
  });
});
