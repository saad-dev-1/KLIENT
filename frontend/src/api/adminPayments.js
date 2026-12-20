import api from './axios';

/** The owner's Payments page (only the BILLING_ADMIN_EMAIL account). */
export const adminPaymentsApi = {
  list: (status = 'pending', page = 1) =>
    api.get('/admin/payments', { params: { status, page } }).then((r) => r.data),
  approve: (id) => api.post(`/admin/payments/${id}/approve`).then((r) => r.data),
  reject: (id, note) => api.post(`/admin/payments/${id}/reject`, { note }).then((r) => r.data),
  proofLink: (id) => api.get(`/admin/payments/${id}/proof-link`).then((r) => r.data),
  /** Writes, reads and deletes a test file; answers 500 with the error when storage fails. */
  storageCheck: () =>
    api.get('/admin/storage-check', { validateStatus: (s) => s === 200 || s === 500 }).then((r) => r.data),
  /** Sends one test email to the owner address; answers 500 with the mailer's error. */
  mailTest: () => api.post('/admin/mail-test', null, { validateStatus: (s) => s === 200 || s === 500 }).then((r) => r.data),
};
