import { Router } from 'express';
import {
  register,
  verifyEmail,
  login,
  refreshToken,
  logout,
  getCurrentUser,
  getSessions,
  revokeSession,
  revokeAllSessions,
  forceLogout,
  resendVerificationEmail,
} from '../controllers/authController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/register', authLimiter, register);
router.get('/verify-email', verifyEmail);
router.post('/resend-verification', authLimiter, resendVerificationEmail);
router.post('/login', authLimiter, login);
router.post('/refresh-token', refreshToken);
router.post('/logout', authenticate, logout);

router.get('/me', authenticate, getCurrentUser);
router.get('/sessions', authenticate, getSessions);
router.post('/sessions/revoke', authenticate, revokeSession);
router.post('/sessions/revoke-all', authenticate, revokeAllSessions);

router.post('/force-logout', authenticate, requireAdmin, forceLogout);

export const authRoutes = router;
