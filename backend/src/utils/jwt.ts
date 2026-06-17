import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UserPayload } from '../types';
import { TokenBlacklist } from '../models/TokenBlacklist';

export const generateAccessToken = (payload: Omit<UserPayload, 'iat' | 'exp'>): string => {
  return (jwt as any).sign(payload, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  });
};

export const generateRefreshToken = (payload: Omit<UserPayload, 'iat' | 'exp'> & { sessionId: string }): string => {
  return (jwt as any).sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  });
};

export const verifyAccessToken = (token: string): UserPayload | null => {
  try {
    return jwt.verify(token, config.jwt.accessSecret) as UserPayload;
  } catch {
    return null;
  }
};

export const verifyRefreshToken = (token: string): (UserPayload & { sessionId: string }) | null => {
  try {
    return jwt.verify(token, config.jwt.refreshSecret) as UserPayload & { sessionId: string };
  } catch {
    return null;
  }
};

export const isTokenBlacklisted = async (token: string): Promise<boolean> => {
  const blacklisted = await TokenBlacklist.findOne({ token });
  return !!blacklisted;
};

export const blacklistToken = async (
  token: string,
  expiresAt: Date,
  reason: 'logout' | 'force_logout' | 'token_compromise'
): Promise<void> => {
  await TokenBlacklist.create({ token, expiresAt, reason });
};

export const getTokenExpiry = (token: string): Date | null => {
  try {
    const decoded = jwt.decode(token) as { exp?: number };
    if (!decoded.exp) return null;
    return new Date(decoded.exp * 1000);
  } catch {
    return null;
  }
};
