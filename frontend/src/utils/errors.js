/** The most useful message from an API error, for a toast. */
export function getErrorMessage(err, fallback = 'Something went wrong') {
  const data = err?.response?.data;
  const firstFieldError = data?.errors ? Object.values(data.errors)[0]?.[0] : null;
  if (firstFieldError) return firstFieldError;
  if (data?.message && err.response.status < 500) return data.message;
  if (!err?.response) return 'Cannot reach the server. Check your connection.';
  return fallback;
}

/** True when the API refused because the Free plan does not include this. */
export function isPlanLimit(err) {
  return err?.response?.status === 402 && err.response.data?.code === 'plan_limit';
}

/** Ask the app to open the upgrade dialog (see UpgradeDialog). */
export function requestUpgrade(detail = {}) {
  window.dispatchEvent(new CustomEvent('klient:upgrade', { detail }));
}
