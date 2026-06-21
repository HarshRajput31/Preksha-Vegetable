import { Router } from 'express';
import * as orderController from '../controllers/order.controller';
import { validate } from '../middleware/validate.middleware';
import { authenticate } from '../middleware/auth.middleware';
import { isStaff } from '../middleware/rbac.middleware';
import { uploadAudio, uploadImages } from '../middleware/upload.middleware';
import { uploadLimiter } from '../middleware/rateLimit.middleware';
import {
  createMediaOrderSchema,
  createTextOrderSchema,
  idParam,
  listOrderQuery,
  updateStatusSchema,
} from '../validators/order.validator';

const router = Router();

router.use(authenticate);

// Customer dashboard summary.
router.get('/summary/me', orderController.mySummary);

// Listing (customers see their own, staff/admin see all).
router.get('/', validate({ query: listOrderQuery }), orderController.list);
router.get('/:id', validate({ params: idParam }), orderController.getOne);

// Order creation.
router.post('/text', validate({ body: createTextOrderSchema }), orderController.createTextOrder);

router.post(
  '/voice',
  uploadLimiter,
  uploadAudio.single('audio'),
  validate({ body: createMediaOrderSchema }),
  orderController.createVoiceOrder,
);

router.post(
  '/photo',
  uploadLimiter,
  uploadImages(5).array('images', 5),
  validate({ body: createMediaOrderSchema }),
  orderController.createPhotoOrder,
);

// Status workflow (staff/admin only).
router.patch(
  '/:id/status',
  isStaff,
  validate({ params: idParam, body: updateStatusSchema }),
  orderController.updateStatus,
);

export default router;
