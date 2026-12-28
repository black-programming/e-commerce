import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import * as analyticsController from '../controllers/analytics.controller.js';
import * as couponController from '../controllers/coupon.controller.js';
import * as engagementController from '../controllers/engagement.controller.js';
import * as inventoryController from '../controllers/inventory.controller.js';
import * as orderController from '../controllers/order.controller.js';
import * as paymentController from '../controllers/payment.controller.js';
import * as productController from '../controllers/product.controller.js';
import { authenticateUser, authorizeRoles } from '../middleware/auth.middleware.js';
import { validateParams, validateQuery, validateRequest } from '../middleware/validateRequest.js';
import {
  analyticsDateQuerySchema,
  reportParamsSchema,
  reportQuerySchema,
} from '../validators/analytics.validator.js';
import {
  couponIdParamSchema,
  createCouponSchema,
  updateCouponSchema,
} from '../validators/coupon.validator.js';
import {
  listReviewsQuerySchema,
  reviewIdParamSchema,
  updateReviewStatusSchema,
} from '../validators/engagement.validator.js';
import {
  listOrdersQuerySchema,
  orderIdParamSchema,
  updateOrderStatusSchema,
} from '../validators/order.validator.js';
import {
  initiateRefundSchema,
  listPaymentsQuerySchema,
  paymentIdParamSchema,
} from '../validators/payment.validator.js';
import {
  adjustInventorySchema,
  inventoryListQuerySchema,
  productIdParamSchema,
} from '../validators/product.validator.js';

const router = Router();

router.use(authenticateUser, authorizeRoles(ROLES.ADMIN));

// Product overview stats
router.get('/products/stats', productController.getProductStats);

// Inventory management & movement history
router.get(
  '/inventory',
  validateQuery(inventoryListQuerySchema),
  inventoryController.getInventoryList
);
router.patch(
  '/inventory/:id',
  validateParams(productIdParamSchema),
  validateRequest(adjustInventorySchema),
  inventoryController.adjustProductInventory
);
router.get(
  '/inventory/:id/history',
  validateParams(productIdParamSchema),
  inventoryController.getProductInventoryHistory
);

// Order management
router.get('/orders/stats', orderController.getOrderStats);
router.get('/orders', validateQuery(listOrdersQuerySchema), orderController.getAdminOrders);
router.get('/orders/:id', validateParams(orderIdParamSchema), orderController.getAdminOrder);
router.patch(
  '/orders/:id/status',
  validateParams(orderIdParamSchema),
  validateRequest(updateOrderStatusSchema),
  orderController.updateOrderStatus
);

// Payment & refund management
router.get('/payments/stats', paymentController.getAdminStats);
router.get('/payments', validateQuery(listPaymentsQuerySchema), paymentController.getAdminPayments);
router.get('/payments/:id', validateParams(paymentIdParamSchema), paymentController.getAdminPayment);
router.post(
  '/payments/:id/refund',
  validateParams(paymentIdParamSchema),
  validateRequest(initiateRefundSchema),
  paymentController.initiateRefund
);

// Dashboard overview, business analytics & reports
router.get(
  '/dashboard/overview',
  validateQuery(analyticsDateQuerySchema),
  analyticsController.getOverview
);
router.get('/dashboard/recent-activity', analyticsController.getRecentActivity);
router.get(
  '/analytics/sales',
  validateQuery(analyticsDateQuerySchema),
  analyticsController.getSales
);
router.get(
  '/analytics/revenue',
  validateQuery(analyticsDateQuerySchema),
  analyticsController.getRevenue
);
router.get(
  '/analytics/orders',
  validateQuery(analyticsDateQuerySchema),
  analyticsController.getOrders
);
router.get(
  '/analytics/products',
  validateQuery(analyticsDateQuerySchema),
  analyticsController.getProducts
);
router.get(
  '/analytics/inventory',
  validateQuery(analyticsDateQuerySchema),
  analyticsController.getInventory
);
router.get(
  '/analytics/customers',
  validateQuery(analyticsDateQuerySchema),
  analyticsController.getCustomers
);
router.get(
  '/analytics/payments',
  validateQuery(analyticsDateQuerySchema),
  analyticsController.getPayments
);
router.get(
  '/reports/:type',
  validateParams(reportParamsSchema),
  validateQuery(reportQuerySchema),
  analyticsController.getReport
);

// Coupon management
router.get('/coupons', couponController.getAdminCoupons);
router.post('/coupons', validateRequest(createCouponSchema), couponController.createAdminCoupon);
router.patch(
  '/coupons/:id',
  validateParams(couponIdParamSchema),
  validateRequest(updateCouponSchema),
  couponController.updateAdminCoupon
);
router.delete(
  '/coupons/:id',
  validateParams(couponIdParamSchema),
  couponController.deleteAdminCoupon
);

// Review moderation
router.get('/reviews', validateQuery(listReviewsQuerySchema), engagementController.listAdminReviews);
router.patch(
  '/reviews/:reviewId/status',
  validateParams(reviewIdParamSchema),
  validateRequest(updateReviewStatusSchema),
  engagementController.updateAdminReviewStatus
);

export default router;
