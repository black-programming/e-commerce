import { Router } from 'express';
import addressRoutes from './address.routes.js';
import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import cartRoutes from './cart.routes.js';
import categoryRoutes from './category.routes.js';
import checkoutRoutes from './checkout.routes.js';
import couponRoutes from './coupon.routes.js';
import {
  notificationsRouter,
  recentlyViewedRouter,
  recommendationsRouter,
  reviewsRouter,
  wishlistRouter,
} from './engagement.routes.js';
import healthRoutes from './health.routes.js';
import orderRoutes from './order.routes.js';
import paymentRoutes from './payment.routes.js';
import productRoutes from './product.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/addresses', addressRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/coupons', couponRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/wishlist', wishlistRouter);
router.use('/reviews', reviewsRouter);
router.use('/notifications', notificationsRouter);
router.use('/recently-viewed', recentlyViewedRouter);
router.use('/recommendations', recommendationsRouter);
router.use('/admin', adminRoutes);

export default router;
