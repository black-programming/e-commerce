import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import * as engagementController from '../controllers/engagement.controller.js';
import * as productController from '../controllers/product.controller.js';
import {
  authenticateUser,
  authorizeRoles,
  optionalAuthenticateUser,
} from '../middleware/auth.middleware.js';
import { uploadProductImagesMiddleware } from '../middleware/upload.middleware.js';
import { validateParams, validateQuery, validateRequest } from '../middleware/validateRequest.js';
import {
  createReviewSchema,
  listReviewsQuerySchema,
  productIdParamSchema as reviewProductIdParamSchema,
} from '../validators/engagement.validator.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  productImageParamsSchema,
  productVariantParamsSchema,
  reorderImagesSchema,
  searchProductsQuerySchema,
  updateProductSchema,
  updateProductStatusSchema,
  updateVariantSchema,
  variantInputSchema,
} from '../validators/product.validator.js';

const router = Router();

// Public routes (register /search and /brands before /:id)
router.get(
  '/',
  optionalAuthenticateUser,
  validateQuery(listProductsQuerySchema),
  productController.getProducts
);
router.get(
  '/search',
  optionalAuthenticateUser,
  validateQuery(searchProductsQuerySchema),
  productController.searchProducts
);
router.get('/brands', productController.getProductBrands);
router.get(
  '/:id/related',
  validateParams(productIdParamSchema),
  productController.getRelatedProducts
);
router.get(
  '/:productId/reviews',
  validateParams(reviewProductIdParamSchema),
  validateQuery(listReviewsQuerySchema),
  engagementController.getProductReviews
);
router.post(
  '/:productId/reviews',
  authenticateUser,
  validateParams(reviewProductIdParamSchema),
  validateRequest(createReviewSchema),
  engagementController.createProductReview
);
router.get(
  '/:id',
  optionalAuthenticateUser,
  validateParams(productIdParamSchema),
  productController.getProduct
);

// Admin-only Product CRUD & Status
router.post(
  '/',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateRequest(createProductSchema),
  productController.createProduct
);
router.put(
  '/:id',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(productIdParamSchema),
  validateRequest(updateProductSchema),
  productController.updateProduct
);
router.patch(
  '/:id/status',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(productIdParamSchema),
  validateRequest(updateProductStatusSchema),
  productController.updateProductStatus
);
router.delete(
  '/:id',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(productIdParamSchema),
  productController.deleteProduct
);

// Admin-only Product Image Management (Cloudinary)
router.post(
  '/:id/images',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(productIdParamSchema),
  uploadProductImagesMiddleware,
  productController.uploadProductImages
);
router.patch(
  '/:id/images/reorder',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(productIdParamSchema),
  validateRequest(reorderImagesSchema),
  productController.reorderProductImages
);
router.delete(
  '/:id/images/:imageId',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(productImageParamsSchema),
  productController.deleteProductImage
);

// Admin-only Product Variants
router.post(
  '/:id/variants',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(productIdParamSchema),
  validateRequest(variantInputSchema),
  productController.addVariant
);
router.put(
  '/:id/variants/:variantId',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(productVariantParamsSchema),
  validateRequest(updateVariantSchema),
  productController.updateVariant
);
router.delete(
  '/:id/variants/:variantId',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(productVariantParamsSchema),
  productController.deleteVariant
);

export default router;
