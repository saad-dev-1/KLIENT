import api from './axios';
import { publicApi } from './publicApi';

export const authApi = {
  forgotPassword: (email) => publicApi.post('/forgot-password', { email }).then((r) => r.data),
  resetPassword: (data) => publicApi.post('/reset-password', data).then((r) => r.data),
  verifyEmail: (code) => api.post('/email/verify', { code }).then((r) => r.data),
  resendCode: () => api.post('/email/resend').then((r) => r.data),
};
