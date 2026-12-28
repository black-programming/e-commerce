import { Router } from 'express';
import * as couponController from '../controllers/coupon.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { validateCouponSchema } from '../validators/coupon.validator.js';

const router = Router();

router.get('/available', couponController.getAvailableCoupons);
router.post(
  '/validate',
  authenticateUser,
  validateRequest(validateCouponSchema),
  couponController.validateCoupon
);

export default router;
