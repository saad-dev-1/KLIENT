import api from './axios';

export const billingApi = {
  get: () => api.get('/billing').then((r) => r.data),
  checkout: (plan = 'pro') => api.post('/billing/checkout', { plan }).then((r) => r.data),
  portal: () => api.post('/billing/portal').then((r) => r.data),
};
