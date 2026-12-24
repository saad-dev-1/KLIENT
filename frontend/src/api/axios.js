import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// An expired or revoked token signs the user out.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = ['/login', '/register', '/demo'].includes(error.config?.url);
    if (error.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login?expired=1';
      }
    }
    // The plan does not include this, or the trial has ended: offer the upgrade dialog.
    if (error.response?.status === 402 && error.response.data?.code === 'plan_limit') {
      window.dispatchEvent(
        new CustomEvent('klient:upgrade', {
          detail: { message: error.response.data.message, feature: error.response.data.feature },
        })
      );
    }
    return Promise.reject(error);
  }
);

export default api;
