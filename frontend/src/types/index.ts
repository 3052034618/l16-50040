export interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  isVerified: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Session {
  id: string;
  sessionId: string;
  browser: string;
  os: string;
  device: string;
  ip: string;
  isCurrent: boolean;
  lastAccessedAt: string;
  createdAt: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  code?: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  name: string;
}
