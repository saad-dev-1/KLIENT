import axios from 'axios';
import { API_URL } from './axios';

/** Client for pages that work without signing in. */
export const publicApi = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

export const publicProjectsApi = {
  get: (token) => publicApi.get(`/public/projects/${token}`).then((r) => r.data),
  submitFeedback: (token, data) =>
    publicApi.post(`/public/projects/${token}/feedback`, data).then((r) => r.data),
};
