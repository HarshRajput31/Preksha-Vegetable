import { Router } from 'express';
import authRoutes from './auth.routes';
import vegetableRoutes from './vegetable.routes';
import orderRoutes from './order.routes';
import notificationRoutes from './notification.routes';
import adminRoutes from './admin.routes';
import posRoutes from './pos.routes';
import uploadRoutes from './upload.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'freshveg-api', time: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/vegetables', vegetableRoutes);
router.use('/orders', orderRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);
router.use('/pos', posRoutes);
router.use('/uploads', uploadRoutes);

export default router;
