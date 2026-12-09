import api from './axios';

export const billingApi = {
  get: () => api.get('/billing').then((r) => r.data),
  checkout: () => api.post('/billing/checkout').then((r) => r.data),
  portal: () => api.post('/billing/portal').then((r) => r.data),
};
