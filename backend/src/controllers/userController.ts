import { Response } from 'express';
import { AuthRequest } from '../types';
import { User } from '../models/User';
import { updateProfileSchema } from '../utils/validation';

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  const { name } = updateProfileSchema.parse(req.body);

  const user = await User.findById(req.user?.userId);
  if (!user) {
    res.status(404).json({
      success: false,
      message: '用户不存在',
    });
    return;
  }

  if (name) {
    user.name = name;
  }

  await user.save();

  res.json({
    success: true,
    message: '个人信息更新成功',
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

export const getAllUsers = async (_req: AuthRequest, res: Response): Promise<void> => {
  const users = await User.find({}).select('-password -verificationToken -verificationTokenExpires');

  res.json({
    success: true,
    data: {
      users,
    },
  });
};

export const getUserById = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  const user = await User.findById(id).select('-password -verificationToken -verificationTokenExpires');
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
      user,
    },
  });
};

export const updateUserRole = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { role } = req.body;

  if (!['user', 'admin'].includes(role)) {
    res.status(400).json({
      success: false,
      message: '无效的角色',
    });
    return;
  }

  const user = await User.findById(id);
  if (!user) {
    res.status(404).json({
      success: false,
      message: '用户不存在',
    });
    return;
  }

  user.role = role;
  await user.save();

  res.json({
    success: true,
    message: '用户角色更新成功',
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

export const getProtectedData = async (req: AuthRequest, res: Response): Promise<void> => {
  res.json({
    success: true,
    message: '这是受保护的数据',
    data: {
      user: req.user,
      timestamp: new Date().toISOString(),
      message: '您已成功访问受保护的接口',
    },
  });
};

export const getAdminData = async (req: AuthRequest, res: Response): Promise<void> => {
  res.json({
    success: true,
    message: '这是管理员专属数据',
    data: {
      admin: req.user,
      timestamp: new Date().toISOString(),
      secret: '只有管理员才能看到这条信息',
    },
  });
};
