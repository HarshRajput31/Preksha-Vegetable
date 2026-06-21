import { Router } from 'express';
import { z } from 'zod';
import * as adminController from '../controllers/admin.controller';
import { authenticate } from '../middleware/auth.middleware';
import { isAdmin, isStaff } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import { uploadImage } from '../middleware/upload.middleware';
import { uploadLimiter } from '../middleware/rateLimit.middleware';

const router = Router();

router.use(authenticate);

// Dashboard analytics — staff + admin.
router.get('/dashboard', isStaff, adminController.dashboard);

// Admin generic upload.
router.post('/uploads', isStaff, uploadLimiter, uploadImage.single('file'), adminController.adminUpload);

// User management — admin only.
router.get('/users', isAdmin, adminController.listUsers);

router.patch(
  '/users/:id/role',
  isAdmin,
  validate({
    params: z.object({ id: z.string().uuid() }),
    body: z.object({ role: z.enum(['CUSTOMER', 'STAFF', 'ADMIN']) }),
  }),
  adminController.setRole,
);

router.patch(
  '/users/:id/active',
  isAdmin,
  validate({
    params: z.object({ id: z.string().uuid() }),
    body: z.object({ isActive: z.boolean() }),
  }),
  adminController.setActive,
);

export default router;
