import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../models/User';
import { Session } from '../models/Session';
import { AuthRequest, UserPayload } from '../types';
import { config } from '../config';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  blacklistToken,
  getTokenExpiry,
  isTokenBlacklisted,
} from '../utils/jwt';
import { sendVerificationEmail, sendNewDeviceLoginAlert, sendForceLogoutNotification } from '../utils/email';
import { getDeviceInfo, isNewDevice } from '../utils/device';
import { generateVerificationToken } from '../utils/password';
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  refreshTokenSchema,
  logoutSchema,
  revokeSessionSchema,
  forceLogoutSchema,
} from '../utils/validation';

export const register = async (req: Request, res: Response): Promise<void> => {
  const { email, password, name } = registerSchema.parse(req.body);

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.status(400).json({
      success: false,
      message: '该邮箱已被注册',
      code: 'EMAIL_EXISTS',
    });
    return;
  }

  const verificationToken = generateVerificationToken();
  const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const user = new User({
    email,
    password,
    name,
    verificationToken,
    verificationTokenExpires,
  });

  await user.save();

  await sendVerificationEmail(email, name, verificationToken);

  res.status(201).json({
    success: true,
    message: '注册成功，请查收验证邮件',
    data: {
      userId: user._id,
      email: user.email,
      name: user.name,
    },
  });
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  const { token } = verifyEmailSchema.parse(req.query);

  const user = await User.findOne({
    verificationToken: token,
    verificationTokenExpires: { $gt: Date.now() },
  });

  if (!user) {
    res.status(400).json({
      success: false,
      message: '验证链接无效或已过期',
      code: 'INVALID_VERIFICATION_TOKEN',
    });
    return;
  }

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationTokenExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: '邮箱验证成功',
  });
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email });
  if (!user) {
    res.status(401).json({
      success: false,
      message: '邮箱或密码错误',
      code: 'INVALID_CREDENTIALS',
    });
    return;
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    res.status(401).json({
      success: false,
      message: '邮箱或密码错误',
      code: 'INVALID_CREDENTIALS',
    });
    return;
  }

  if (!user.isVerified) {
    res.status(401).json({
      success: false,
      message: '请先验证您的邮箱',
      code: 'EMAIL_NOT_VERIFIED',
    });
    return;
  }

  const deviceInfo = getDeviceInfo(req);
  const sessionId = uuidv4();

  const isNew = await isNewDevice(user._id.toString(), deviceInfo.fingerprint, Session);

  const payload: Omit<UserPayload, 'iat' | 'exp'> = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    sessionId,
  };

  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken({ ...payload, sessionId });

  const refreshTokenExpiry = getTokenExpiry(refreshToken);
  if (!refreshTokenExpiry) {
    res.status(500).json({
      success: false,
      message: '生成令牌失败',
    });
    return;
  }

  await Session.create({
    userId: user._id,
    sessionId,
    refreshToken,
    refreshTokenExpires: refreshTokenExpiry,
    ...deviceInfo,
  });

  user.lastLoginAt = new Date();
  await user.save();

  if (isNew) {
    await sendNewDeviceLoginAlert(user.email, user.name, {
      browser: deviceInfo.browser,
      os: deviceInfo.os,
      ip: deviceInfo.ip,
      time: new Date().toLocaleString('zh-CN'),
    });
  }

  res.cookie('accessToken', accessToken, {
    ...config.cookie,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie('refreshToken', refreshToken, {
    ...config.cookie,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    message: '登录成功',
    data: {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    },
  });
};

export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  refreshTokenSchema.parse(req.body);

  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    res.status(401).json({
      success: false,
      message: '未提供刷新令牌',
      code: 'NO_REFRESH_TOKEN',
    });
    return;
  }

  const blacklisted = await isTokenBlacklisted(refreshToken);
  if (blacklisted) {
    res.clearCookie('accessToken', config.cookie);
    res.clearCookie('refreshToken', config.cookie);
    res.status(401).json({
      success: false,
      message: '刷新令牌已失效，请重新登录',
      code: 'REFRESH_TOKEN_BLACKLISTED',
    });
    return;
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload) {
    res.clearCookie('accessToken', config.cookie);
    res.clearCookie('refreshToken', config.cookie);
    res.status(401).json({
      success: false,
      message: '刷新令牌无效或已过期，请重新登录',
      code: 'REFRESH_TOKEN_INVALID',
    });
    return;
  }

  const session = await Session.findOne({ sessionId: payload.sessionId, isActive: true });
  if (!session) {
    res.clearCookie('accessToken', config.cookie);
    res.clearCookie('refreshToken', config.cookie);
    res.status(401).json({
      success: false,
      message: '会话不存在或已注销，请重新登录',
      code: 'SESSION_NOT_FOUND',
    });
    return;
  }

  const user = await User.findById(payload.userId);
  if (!user || !user.isVerified) {
    res.clearCookie('accessToken', config.cookie);
    res.clearCookie('refreshToken', config.cookie);
    res.status(401).json({
      success: false,
      message: '用户不存在或未验证，请重新登录',
      code: 'USER_INVALID',
    });
    return;
  }

  const newPayload: Omit<UserPayload, 'iat' | 'exp'> = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    sessionId: payload.sessionId,
  };

  const newAccessToken = generateAccessToken(newPayload);
  const newRefreshToken = generateRefreshToken({ ...newPayload, sessionId: payload.sessionId });

  const newRefreshTokenExpiry = getTokenExpiry(newRefreshToken);
  if (!newRefreshTokenExpiry) {
    res.status(500).json({
      success: false,
      message: '生成令牌失败',
    });
    return;
  }

  session.refreshToken = newRefreshToken;
  session.refreshTokenExpires = newRefreshTokenExpiry;
  session.lastAccessedAt = new Date();
  await session.save();

  const oldRefreshTokenExpiry = getTokenExpiry(refreshToken);
  if (oldRefreshTokenExpiry) {
    await blacklistToken(refreshToken, oldRefreshTokenExpiry, 'logout');
  }

  res.cookie('accessToken', newAccessToken, {
    ...config.cookie,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie('refreshToken', newRefreshToken, {
    ...config.cookie,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    success: true,
    message: '令牌刷新成功',
  });
};

export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  logoutSchema.parse(req.body);

  const refreshToken = req.cookies?.refreshToken;
  const accessToken = req.cookies?.accessToken;

  if (refreshToken) {
    const payload = verifyRefreshToken(refreshToken);
    if (payload) {
      await Session.updateOne(
        { sessionId: payload.sessionId },
        { isActive: false }
      );

      const expiry = getTokenExpiry(refreshToken);
      if (expiry) {
        await blacklistToken(refreshToken, expiry, 'logout');
      }
    }
  }

  if (accessToken) {
    const expiry = getTokenExpiry(accessToken);
    if (expiry) {
      await blacklistToken(accessToken, expiry, 'logout');
    }
  }

  res.clearCookie('accessToken', config.cookie);
  res.clearCookie('refreshToken', config.cookie);

  res.json({
    success: true,
    message: '登出成功',
  });
};

export const getCurrentUser = async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await User.findById(req.user?.userId).select('-password -verificationToken -verificationTokenExpires');

  if (!user) {
    res.status(404).json({
      success: false,
      message: '用户不存在',
    });
    return;
  }

  res.json({
    success: true,
    data: {
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        isVerified: user.isVerified,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      },
    },
  });
};

export const getSessions = async (req: AuthRequest, res: Response): Promise<void> => {
  const sessions = await Session.find({
    userId: req.user?.userId,
    isActive: true,
  }).sort({ lastAccessedAt: -1 });

  const currentRefreshToken = req.cookies?.refreshToken;
  const currentPayload = currentRefreshToken ? verifyRefreshToken(currentRefreshToken) : null;

  const sessionsWithCurrent = sessions.map((session) => ({
    id: session._id,
    sessionId: session.sessionId,
    browser: session.browser,
    os: session.os,
    device: session.device,
    ip: session.ip,
    isCurrent: session.sessionId === currentPayload?.sessionId,
    lastAccessedAt: session.lastAccessedAt,
    createdAt: session.createdAt,
  }));

  res.json({
    success: true,
    data: {
      sessions: sessionsWithCurrent,
    },
  });
};

export const revokeSession = async (req: AuthRequest, res: Response): Promise<void> => {
  const { sessionId } = revokeSessionSchema.parse(req.body);

  const session = await Session.findOne({
    sessionId,
    userId: req.user?.userId,
    isActive: true,
  });

  if (!session) {
    res.status(404).json({
      success: false,
      message: '会话不存在或已注销',
    });
    return;
  }

  session.isActive = false;
  await session.save();

  const expiry = getTokenExpiry(session.refreshToken);
  if (expiry) {
    await blacklistToken(session.refreshToken, expiry, 'logout');
  }

  res.json({
    success: true,
    message: '会话已注销',
  });
};

export const revokeAllSessions = async (req: AuthRequest, res: Response): Promise<void> => {
  const sessions = await Session.find({
    userId: req.user?.userId,
    isActive: true,
  });

  for (const session of sessions) {
    session.isActive = false;
    await session.save();

    const expiry = getTokenExpiry(session.refreshToken);
    if (expiry) {
      await blacklistToken(session.refreshToken, expiry, 'logout');
    }
  }

  res.clearCookie('accessToken', config.cookie);
  res.clearCookie('refreshToken', config.cookie);

  res.json({
    success: true,
    message: '所有会话已注销',
  });
};

export const forceLogout = async (req: AuthRequest, res: Response): Promise<void> => {
  const { userId } = forceLogoutSchema.parse(req.body);

  const user = await User.findById(userId);
  if (!user) {
    res.status(404).json({
      success: false,
      message: '用户不存在',
    });
    return;
  }

  const sessions = await Session.find({
    userId,
    isActive: true,
  });

  for (const session of sessions) {
    session.isActive = false;
    await session.save();

    const expiry = getTokenExpiry(session.refreshToken);
    if (expiry) {
      await blacklistToken(session.refreshToken, expiry, 'force_logout');
    }
  }

  await sendForceLogoutNotification(user.email, user.name);

  res.json({
    success: true,
    message: '用户已被强制下线',
    data: {
      revokedSessions: sessions.length,
    },
  });
};

export const resendVerificationEmail = async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    res.status(404).json({
      success: false,
      message: '用户不存在',
    });
    return;
  }

  if (user.isVerified) {
    res.status(400).json({
      success: false,
      message: '该邮箱已验证',
    });
    return;
  }

  const verificationToken = generateVerificationToken();
  const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  user.verificationToken = verificationToken;
  user.verificationTokenExpires = verificationTokenExpires;
  await user.save();

  await sendVerificationEmail(email, user.name, verificationToken);

  res.json({
    success: true,
    message: '验证邮件已重新发送',
  });
};
