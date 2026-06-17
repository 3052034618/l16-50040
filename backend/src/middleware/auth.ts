import { Response, NextFunction } from 'express';
import { AuthRequest, UserPayload } from '../types';
import { verifyAccessToken, isTokenBlacklisted } from '../utils/jwt';
import { User } from '../models/User';
import { Session } from '../models/Session';

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const accessToken = req.cookies?.accessToken || req.headers.authorization?.replace('Bearer ', '');

    if (!accessToken) {
      res.status(401).json({
        success: false,
        message: '未提供访问令牌',
        code: 'NO_TOKEN',
      });
      return;
    }

    const blacklisted = await isTokenBlacklisted(accessToken);
    if (blacklisted) {
      res.status(401).json({
        success: false,
        message: '令牌已失效，请重新登录',
        code: 'TOKEN_BLACKLISTED',
      });
      return;
    }

    const payload = verifyAccessToken(accessToken);
    if (!payload) {
      res.status(401).json({
        success: false,
        message: '访问令牌无效或已过期',
        code: 'TOKEN_INVALID',
      });
      return;
    }

    if (payload.sessionId) {
      const session = await Session.findOne({
        sessionId: payload.sessionId,
        isActive: true,
      });
      if (!session) {
        res.status(401).json({
          success: false,
          message: '会话已失效，请重新登录',
          code: 'SESSION_INACTIVE',
        });
        return;
      }
    }

    const user = await User.findById(payload.userId).select('-password');
    if (!user) {
      res.status(401).json({
        success: false,
        message: '用户不存在',
        code: 'USER_NOT_FOUND',
      });
      return;
    }

    if (!user.isVerified) {
      res.status(401).json({
        success: false,
        message: '邮箱未验证，请先验证邮箱',
        code: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    req.user = payload as UserPayload;
    req.sessionId = payload.sessionId;
    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: '认证失败',
      error: error instanceof Error ? error.message : '未知错误',
    });
  }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: '需要管理员权限',
      code: 'ADMIN_REQUIRED',
    });
    return;
  }
  next();
};
