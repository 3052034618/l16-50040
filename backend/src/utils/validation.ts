import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(6, '密码至少需要6个字符'),
  name: z.string().min(2, '姓名至少需要2个字符').max(50, '姓名不能超过50个字符'),
});

export const loginSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(1, '请输入密码'),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1, '验证令牌不能为空'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().optional(),
});

export const logoutSchema = z.object({
  sessionId: z.string().optional(),
});

export const revokeSessionSchema = z.object({
  sessionId: z.string().min(1, '会话ID不能为空'),
});

export const forceLogoutSchema = z.object({
  userId: z.string().min(1, '用户ID不能为空'),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2, '姓名至少需要2个字符').max(50, '姓名不能超过50个字符').optional(),
});
