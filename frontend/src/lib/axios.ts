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

      if (errorCode === 'TOKEN_INVALID' || errorCode === 'NO_TOKEN' || errorCode === 'TOKEN_BLACKLISTED') {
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

      if (errorCode === 'REFRESH_TOKEN_INVALID' || errorCode === 'REFRESH_TOKEN_BLACKLISTED' || errorCode === 'SESSION_NOT_FOUND' || errorCode === 'USER_INVALID') {
        useAuthStore.getState().clearAuth();
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
