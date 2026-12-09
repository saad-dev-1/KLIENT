import api from './axios';
import { downloadFromApi } from '../utils/download';

export const invoicesApi = {
  list: () => api.get('/invoices').then((r) => r.data),
  get: (id) => api.get(`/invoices/${id}`).then((r) => r.data),
  create: (data) => api.post('/invoices', data).then((r) => r.data),
  update: (id, data) => api.put(`/invoices/${id}`, data).then((r) => r.data),
  delete: (id) => api.delete(`/invoices/${id}`).then((r) => r.data),
  markPaid: (id) => api.post(`/invoices/${id}/mark-paid`).then((r) => r.data),
  /** Email the PDF to the client; the invoice becomes "sent". */
  send: (id, message) => api.post(`/invoices/${id}/send`, { message }).then((r) => r.data),
  downloadPdf: (id, number) => downloadFromApi(`/invoices/${id}/pdf`, `${number}.pdf`),
};
