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

  twoFactorSetup: (current_password) =>
    api.post('/two-factor/setup', { current_password }).then((r) => r.data),

  twoFactorConfirm: (code) =>
    api.post('/two-factor/confirm', { code }).then((r) => r.data),

  twoFactorDisable: (data) =>
    api.post('/two-factor/disable', data).then((r) => r.data),
};