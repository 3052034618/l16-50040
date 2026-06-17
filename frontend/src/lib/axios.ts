import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/authStore';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: AxiosError | null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(null);
    }
  });
  failedQueue = [];
};

const REFRESHABLE_CODES = new Set(['TOKEN_INVALID', 'NO_TOKEN']);

const FATAL_CODES = new Set([
  'SESSION_INACTIVE',
  'TOKEN_BLACKLISTED',
  'REFRESH_TOKEN_INVALID',
  'REFRESH_TOKEN_BLACKLISTED',
  'SESSION_NOT_FOUND',
  'USER_INVALID',
  'USER_NOT_FOUND',
  'NO_REFRESH_TOKEN',
]);

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const response = error.response;

    if (response?.status === 401 && !originalRequest._retry) {
      const errorCode = (response.data as { code?: string })?.code;

      if (FATAL_CODES.has(errorCode || '')) {
        useAuthStore.getState().clearAuth();
        return Promise.reject(error);
      }

      if (REFRESHABLE_CODES.has(errorCode || '')) {
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then(() => api(originalRequest))
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          await api.post('/auth/refresh-token');
          processQueue(null);
          return api(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError as AxiosError);
          useAuthStore.getState().clearAuth();
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
