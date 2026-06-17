import api from '../lib/axios';
import { ApiResponse, User, Session, LoginCredentials, RegisterCredentials } from '../types';

export const authApi = {
  register: (data: RegisterCredentials) =>
    api.post<ApiResponse<{ userId: string; email: string; name: string }>>('/auth/register', data),

  verifyEmail: (token: string) =>
    api.get<ApiResponse>(`/auth/verify-email?token=${token}`),

  resendVerification: (email: string) =>
    api.post<ApiResponse>('/auth/resend-verification', { email }),

  login: (data: LoginCredentials) =>
    api.post<ApiResponse<{ user: User }>>('/auth/login', data),

  refreshToken: () =>
    api.post<ApiResponse>('/auth/refresh-token'),

  logout: () =>
    api.post<ApiResponse>('/auth/logout'),

  getCurrentUser: () =>
    api.get<ApiResponse<{ user: User }>>('/auth/me'),

  getSessions: () =>
    api.get<ApiResponse<{ sessions: Session[] }>>('/auth/sessions'),

  revokeSession: (sessionId: string) =>
    api.post<ApiResponse>('/auth/sessions/revoke', { sessionId }),

  revokeAllSessions: () =>
    api.post<ApiResponse>('/auth/sessions/revoke-all'),

  forceLogout: (userId: string) =>
    api.post<ApiResponse<{ revokedSessions: number }>>('/auth/force-logout', { userId }),
};

export const userApi = {
  updateProfile: (data: { name?: string }) =>
    api.put<ApiResponse<{ user: User }>>('/users/profile', data),

  getProtectedData: () =>
    api.get<ApiResponse<{ user: User; timestamp: string; message: string }>>('/users/protected'),

  getAdminData: () =>
    api.get<ApiResponse<{ admin: User; timestamp: string; secret: string }>>('/users/admin'),

  getAllUsers: () =>
    api.get<ApiResponse<{ users: User[] }>>('/users'),

  getUserById: (id: string) =>
    api.get<ApiResponse<{ user: User }>>(`/users/${id}`),

  updateUserRole: (id: string, role: 'user' | 'admin') =>
    api.put<ApiResponse<{ user: User }>>(`/users/${id}/role`, { role }),
};
