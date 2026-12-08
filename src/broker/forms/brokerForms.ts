import { adminErrorMessage } from '../../admin/forms/adminForms';

/** API error text as the API wrote it (never reworded); the same helper the admin screens use. */
export const brokerErrorMessage = adminErrorMessage;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function toLogin(form: { email: string; password: string }) {
  const email = form.email.trim().toLowerCase();
  if (!email || !form.password) return 'Enter your email and password.';
  return { email, password: form.password };
}

export function toEmail(value: string): string | { email: string } {
  const email = value.trim().toLowerCase();
  if (!email) return 'Enter your email address.';
  if (!EMAIL.test(email)) return 'Enter a valid email address.';
  return { email };
}

/** A new password typed twice. Length rules belong to the server; its message is shown as is. */
export function checkNewPassword(password: string, again: string): string | null {
  if (!password) return 'Enter a new password.';
  if (password !== again) return 'The passwords do not match.';
  return null;
}
