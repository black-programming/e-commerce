import { Router } from 'express';
import * as ctrl from '../controllers/engagement.controller.js';
import { authenticateUser, optionalAuthenticateUser } from '../middleware/auth.middleware.js';
import { validateParams, validateQuery, validateRequest } from '../middleware/validateRequest.js';
import {
  addWishlistItemSchema,
  listNotificationsQuerySchema,
  notificationIdParamSchema,
  productIdParamSchema,
  recommendationsQuerySchema,
  reviewIdParamSchema,
  updateReviewSchema,
  wishlistItemParamSchema,
} from '../validators/engagement.validator.js';

export const wishlistRouter = Router();
wishlistRouter.use(authenticateUser);
wishlistRouter.get('/', ctrl.getWishlist);
wishlistRouter.post('/items', validateRequest(addWishlistItemSchema), ctrl.addToWishlist);
wishlistRouter.delete(
  '/items/:itemId',
  validateParams(wishlistItemParamSchema),
  ctrl.removeWishlistItem
);
wishlistRouter.delete('/', ctrl.clearWishlist);

export const reviewsRouter = Router();
reviewsRouter.use(authenticateUser);
reviewsRouter.put(
  '/:reviewId',
  validateParams(reviewIdParamSchema),
  validateRequest(updateReviewSchema),
  ctrl.updateReview
);
reviewsRouter.delete('/:reviewId', validateParams(reviewIdParamSchema), ctrl.deleteReview);

export const notificationsRouter = Router();
notificationsRouter.use(authenticateUser);
notificationsRouter.get(
  '/',
  validateQuery(listNotificationsQuerySchema),
  ctrl.getNotifications
);
notificationsRouter.get('/unread-count', ctrl.getUnreadNotificationCount);
notificationsRouter.patch('/read-all', ctrl.markAllNotificationsRead);
notificationsRouter.patch(
  '/:notificationId/read',
  validateParams(notificationIdParamSchema),
  ctrl.markNotificationRead
);
notificationsRouter.delete(
  '/:notificationId',
  validateParams(notificationIdParamSchema),
  ctrl.deleteNotification
);

export const recentlyViewedRouter = Router();
recentlyViewedRouter.use(authenticateUser);
recentlyViewedRouter.get('/', ctrl.getRecentlyViewed);
recentlyViewedRouter.post(
  '/:productId',
  validateParams(productIdParamSchema),
  ctrl.recordRecentlyViewed
);
recentlyViewedRouter.delete('/', ctrl.clearRecentlyViewed);

export const recommendationsRouter = Router();
recommendationsRouter.get(
  '/',
  optionalAuthenticateUser,
  validateQuery(recommendationsQuerySchema),
  ctrl.getRecommendations
);
