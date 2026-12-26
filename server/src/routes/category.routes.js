import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import * as categoryController from '../controllers/category.controller.js';
import {
  authenticateUser,
  authorizeRoles,
  optionalAuthenticateUser,
} from '../middleware/auth.middleware.js';
import { validateParams, validateRequest } from '../middleware/validateRequest.js';
import {
  createCategorySchema,
  updateCategorySchema,
  uuidParamSchema,
} from '../validators/category.validator.js';

const router = Router();

// Public routes
router.get('/', optionalAuthenticateUser, categoryController.getCategories);
router.get('/:id', validateParams(uuidParamSchema), categoryController.getCategory);

// Admin-only routes
router.post(
  '/',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateRequest(createCategorySchema),
  categoryController.createCategory
);
router.put(
  '/:id',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(uuidParamSchema),
  validateRequest(updateCategorySchema),
  categoryController.updateCategory
);
router.delete(
  '/:id',
  authenticateUser,
  authorizeRoles(ROLES.ADMIN),
  validateParams(uuidParamSchema),
  categoryController.deleteCategory
);

export default router;
