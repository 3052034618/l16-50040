import { create } from 'zustand';
import { User, AuthState } from '../types';
import { authApi } from '../services/api';

interface AuthStore extends AuthState {
  setUser: (user: User | null) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  clearAuth: () => void;
  checkAuth: () => Promise<void>;
  sessionGuard: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  register: (email: string, password: string, name: string) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  clearAuth: () => {
    set({ user: null, isAuthenticated: false, error: null, isLoading: false });
    if (window.location.pathname !== '/login' && window.location.pathname !== '/register' && window.location.pathname !== '/verify-email') {
      window.location.href = '/login';
    }
  },

  checkAuth: async () => {
    set({ isLoading: true });
    try {
      const response = await authApi.getCurrentUser();
      if (response.data.success && response.data.data?.user) {
        set({
          user: response.data.data.user,
          isAuthenticated: true,
          error: null,
        });
      } else {
        set({ user: null, isAuthenticated: false });
      }
    } catch {
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  sessionGuard: async () => {
    try {
      const response = await authApi.getCurrentUser();
      if (!response.data.success || !response.data.data?.user) {
        get().clearAuth();
      }
    } catch {
      get().clearAuth();
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.login({ email, password });
      if (response.data.success && response.data.data?.user) {
        set({
          user: response.data.data.user,
          isAuthenticated: true,
          error: null,
        });
        return { success: true, message: response.data.message };
      }
      return { success: false, message: response.data.message };
    } catch (error) {
      const axiosError = error as { response?: { data?: { message?: string; code?: string } } };
      const message = axiosError.response?.data?.message || '登录失败，请重试';
      set({ error: message });
      return { success: false, message };
    } finally {
      set({ isLoading: false });
    }
  },

  register: async (email, password, name) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.register({ email, password, name });
      return { success: response.data.success, message: response.data.message };
    } catch (error) {
      const axiosError = error as { response?: { data?: { message?: string; errors?: Array<{ message: string }> } } };
      const errors = axiosError.response?.data?.errors;
      const message = errors
        ? errors.map((e) => e.message).join(', ')
        : axiosError.response?.data?.message || '注册失败，请重试';
      set({ error: message });
      return { success: false, message };
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
    } finally {
      get().clearAuth();
    }
  },
}));
