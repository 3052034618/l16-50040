import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('Error:', error);

  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: '请求参数验证失败',
      errors: error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  if (error.name === 'MongoServerError' && error.message.includes('E11000')) {
    res.status(400).json({
      success: false,
      message: '该邮箱已被注册',
      code: 'DUPLICATE_EMAIL',
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: error.message || '服务器内部错误',
    code: 'INTERNAL_ERROR',
  });
};

export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: '请求的资源不存在',
    code: 'NOT_FOUND',
  });
};
