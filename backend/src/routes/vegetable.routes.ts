import { Router } from 'express';
import * as vegController from '../controllers/vegetable.controller';
import { validate } from '../middleware/validate.middleware';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';
import { isStaff } from '../middleware/rbac.middleware';
import { uploadImage } from '../middleware/upload.middleware';
import { uploadLimiter } from '../middleware/rateLimit.middleware';
import {
  createVegetableSchema,
  idParam,
  listVegetableQuery,
  updateVegetableSchema,
} from '../validators/vegetable.validator';

const router = Router();

// Public catalog (optional auth so we can personalize later).
router.get('/', optionalAuth, validate({ query: listVegetableQuery }), vegController.list);
router.get('/:id', optionalAuth, validate({ params: idParam }), vegController.getOne);

// Staff/Admin inventory management.
router.post('/', authenticate, isStaff, validate({ body: createVegetableSchema }), vegController.create);
router.patch(
  '/:id',
  authenticate,
  isStaff,
  validate({ params: idParam, body: updateVegetableSchema }),
  vegController.update,
);
router.delete('/:id', authenticate, isStaff, validate({ params: idParam }), vegController.remove);

router.post(
  '/:id/image',
  authenticate,
  isStaff,
  uploadLimiter,
  validate({ params: idParam }),
  uploadImage.single('image'),
  vegController.uploadVegetableImage,
);

export default router;
