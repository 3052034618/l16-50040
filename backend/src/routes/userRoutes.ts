import { Router } from 'express';
import {
  updateProfile,
  getAllUsers,
  getUserById,
  updateUserRole,
  getProtectedData,
  getAdminData,
} from '../controllers/userController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { apiLimiter } from '../middleware/rateLimiter';

const router = Router();

router.use(apiLimiter);

router.get('/protected', authenticate, getProtectedData);
router.get('/admin', authenticate, requireAdmin, getAdminData);

router.put('/profile', authenticate, updateProfile);

router.get('/', authenticate, requireAdmin, getAllUsers);
router.get('/:id', authenticate, requireAdmin, getUserById);
router.put('/:id/role', authenticate, requireAdmin, updateUserRole);

export const userRoutes = router;
