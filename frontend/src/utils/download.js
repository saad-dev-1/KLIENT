import api from '../api/axios';

/**
 * Download a file from an authenticated API route. A plain link or
 * window.open would not send the Bearer token.
 */
export async function downloadFromApi(path, filename) {
  const response = await api.get(path, { responseType: 'blob' });
  saveBlob(response.data, filename);
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
