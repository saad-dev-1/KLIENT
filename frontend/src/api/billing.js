import api from './axios';

export const billingApi = {
  get: () => api.get('/billing').then((r) => r.data),
  checkout: (plan = 'pro') => api.post('/billing/checkout', { plan }).then((r) => r.data),
  cancel: () => api.post('/billing/cancel').then((r) => r.data),
};
