import { Router } from 'express';
import * as posController from '../controllers/pos.controller';
import { authenticate } from '../middleware/auth.middleware';
import { isStaff } from '../middleware/rbac.middleware';
import { validate } from '../middleware/validate.middleware';
import { createSaleSchema, listSaleQuery } from '../validators/pos.validator';

const router = Router();

// POS is staff/admin only.
router.use(authenticate, isStaff);

router.get('/summary/today', posController.todaySummary);
router.get('/', validate({ query: listSaleQuery }), posController.listSales);
router.get('/:id', posController.getSale);
router.post('/', validate({ body: createSaleSchema }), posController.createSale);

export default router;
