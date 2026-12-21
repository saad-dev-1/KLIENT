import api from './axios';

export const settingsApi = {
  updateBranding: (data) =>
    api.put('/settings/branding', data).then((r) => r.data),

  updateProfile: (data) =>
    api.put('/settings/profile', data).then((r) => r.data),

  updatePassword: (data) =>
    api.put('/settings/password', data).then((r) => r.data),

  updateCurrency: (currency) =>
    api.put('/settings/currency', { currency }).then((r) => r.data),
};