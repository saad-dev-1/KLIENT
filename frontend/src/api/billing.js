import api from './axios';

export const billingApi = {
  get: () => api.get('/billing').then((r) => r.data),
  checkout: (plan = 'pro') => api.post('/billing/checkout', { plan }).then((r) => r.data),
  cancel: () => api.post('/billing/cancel').then((r) => r.data),

  /** Sends the transaction ID (and an optional screenshot) of a manual payment. */
  submitManual: ({ plan, method, reference, proof }) => {
    const formData = new FormData();
    formData.append('plan', plan);
    formData.append('method', method);
    formData.append('reference', reference);
    if (proof) formData.append('proof', proof);
    return api
      .post('/billing/manual', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
};

/** Tells Settings to load the plan again (after a payment was sent). */
export const notifyBillingChanged = () => window.dispatchEvent(new Event('klient:billing-changed'));
