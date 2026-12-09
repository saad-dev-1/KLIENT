/** The most useful message from an API error, for a toast. */
export function getErrorMessage(err, fallback = 'Something went wrong') {
  const data = err?.response?.data;
  const firstFieldError = data?.errors ? Object.values(data.errors)[0]?.[0] : null;
  if (firstFieldError) return firstFieldError;
  if (data?.message && err.response.status < 500) return data.message;
  if (!err?.response) return 'Cannot reach the server. Check your connection.';
  return fallback;
}
