import { Request } from 'express';
import { JwtPayload } from 'jsonwebtoken';

export interface UserPayload extends JwtPayload {
  userId: string;
  email: string;
  role: 'user' | 'admin';
  sessionId: string;
}

export interface AuthRequest extends Request {
  user?: UserPayload;
  sessionId?: string;
}

export interface DeviceInfo {
  userAgent: string;
  browser: string;
  os: string;
  device: string;
  ip: string;
  fingerprint: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export type UserRole = 'user' | 'admin';
