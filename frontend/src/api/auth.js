import { publicApi } from './publicApi';

export const authApi = {
  forgotPassword: (email) => publicApi.post('/forgot-password', { email }).then((r) => r.data),
  resetPassword: (data) => publicApi.post('/reset-password', data).then((r) => r.data),
};
