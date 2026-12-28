import { Router } from 'express';
import * as orderController from '../controllers/order.controller.js';
import * as paymentController from '../controllers/payment.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateParams, validateQuery, validateRequest } from '../middleware/validateRequest.js';
import {
  cancelOrderSchema,
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  returnOrderSchema,
} from '../validators/order.validator.js';

const router = Router();

router.use(authenticateUser);

router.post('/', validateRequest(createOrderSchema), orderController.placeOrder);
router.get('/', validateQuery(listOrdersQuerySchema), orderController.getMyOrders);
router.get('/:id', validateParams(orderIdParamSchema), orderController.getMyOrder);
router.get(
  '/:id/tracking',
  validateParams(orderIdParamSchema),
  orderController.getMyOrderTracking
);
router.get(
  '/:id/payment',
  validateParams(orderIdParamSchema),
  paymentController.getOrderPayment
);
router.post(
  '/:id/cancel',
  validateParams(orderIdParamSchema),
  validateRequest(cancelOrderSchema),
  orderController.cancelMyOrder
);
router.post(
  '/:id/return',
  validateParams(orderIdParamSchema),
  validateRequest(returnOrderSchema),
  orderController.requestReturn
);

export default router;
