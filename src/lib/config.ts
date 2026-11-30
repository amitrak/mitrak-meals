export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Hearth';

export const REPO_URL =
  import.meta.env.VITE_REPO_URL || 'https://github.com/amitrak/hearth-meals';

export const SMS_RECIPIENT_NAME = import.meta.env.VITE_SMS_RECIPIENT_NAME || '';
export const SMS_RECIPIENT_PHONE = import.meta.env.VITE_SMS_RECIPIENT_PHONE || '';

export function isDemoMode(): boolean {
  if (import.meta.env.VITE_DEMO_MODE === 'true') return true;
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') return true;
  }
  return false;
}
