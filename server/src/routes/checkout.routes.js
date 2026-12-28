import { Router } from 'express';
import * as checkoutController from '../controllers/checkout.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { validateCheckoutSchema } from '../validators/checkout.validator.js';

const router = Router();

router.get('/shipping-methods', checkoutController.listShippingMethods);
router.post(
  '/validate',
  authenticateUser,
  validateRequest(validateCheckoutSchema),
  checkoutController.validateCheckout
);

export default router;
