/** The broker app's own token key: never the admin (`stockkart_admin_token`) or shop key. */
export const BROKER_TOKEN_STORAGE_KEY = 'stockkart.broker.token';

export function getBrokerToken(): string | null {
  return typeof window === 'undefined' ? null : localStorage.getItem(BROKER_TOKEN_STORAGE_KEY);
}

export function setBrokerToken(token: string): void {
  localStorage.setItem(BROKER_TOKEN_STORAGE_KEY, token);
}

export function clearBrokerToken(): void {
  localStorage.removeItem(BROKER_TOKEN_STORAGE_KEY);
}
