import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { paymentRateLimiter } from '../middleware/rateLimiter.js';
import { validateParams, validateQuery, validateRequest } from '../middleware/validateRequest.js';
import {
  createPaymentOrderSchema,
  listPaymentsQuerySchema,
  paymentIdParamSchema,
  recordPaymentFailureSchema,
  verifyPaymentSchema,
} from '../validators/payment.validator.js';

const router = Router();

router.use(authenticateUser);

router.post('/create-order', paymentRateLimiter, validateRequest(createPaymentOrderSchema), paymentController.createPaymentOrder);
router.post('/verify', paymentRateLimiter, validateRequest(verifyPaymentSchema), paymentController.verifyPayment);
router.post('/failure', paymentRateLimiter, validateRequest(recordPaymentFailureSchema), paymentController.recordFailure);
router.get('/', validateQuery(listPaymentsQuerySchema), paymentController.getMyPayments);
router.get('/:id', validateParams(paymentIdParamSchema), paymentController.getMyPayment);

export default router;
